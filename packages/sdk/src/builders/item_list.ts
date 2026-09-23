/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ItemListNode, ListDensity, ListEntry, ListItem, Target } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import { completeTarget, readRecordValue, toStateAddress } from '../utils.ts'
import type { Paginator } from '../paginator.ts'
import type { LinkTarget } from './link_target.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import type { RequestContext } from '../request_context.ts'
import { E_LIST_POSITION_OVERFULL, E_LIST_WITHOUT_TITLE } from '../errors.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  Linkable,
  Nodeable,
  RecordLike,
  ReportDefect,
  StateBinding,
  TargetBuilderContract,
} from '../types.ts'

/** The name of one position on a list item. */
type Position = 'leading' | 'title' | 'description' | 'meta' | 'trailing'

/** The positions in the order they render. */
const POSITIONS: Position[] = ['leading', 'title', 'description', 'meta', 'trailing']

/** How many entries each bounded position draws ([[0159]]). */
const LIMITS: Partial<Record<Position, number>> = {
  leading: 2,
  trailing: 2,
  meta: 4,
}

/** One field or several, as every position accepts them. */
type PositionInput<Row> =
  FieldBuilderContract<string, unknown, Row> | readonly FieldBuilderContract<string, unknown, Row>[]

/**
 * The fields of one item, keyed by the position they fill. An optional
 * position accepts `undefined` in place, so a branch per row can leave a
 * position out with one expression.
 */
export type ListItemFieldsInput<Row> = {
  leading?: PositionInput<Row> | undefined
  title: PositionInput<Row>
  description?: PositionInput<Row> | undefined
  meta?: PositionInput<Row> | undefined
  trailing?: PositionInput<Row> | undefined
}

/** What the builder needs to emit one item: its row, its index, and where defects go. */
type ItemEmit<Row> = {
  row: Row
  index: number
  onDefect: DefectReporter
}

/**
 * Configures one item of an item list ([[0161]]). The callback given to
 * `list(rows, callback)` receives one per row, with the row beside it, and
 * describes that row on its own: which fields fill its positions, where it
 * leads, and which controls it offers. Nothing configured here is shared
 * with another item.
 *
 * The methods mirror the record list's, so the two modes read alike.
 */
export class ListItemBuilder<Row extends RecordLike = RecordLike> {
  /** The fields each position draws, in the order they render. */
  #fields: Record<Position, FieldBuilderContract<string, unknown, never>[]> = {
    leading: [],
    title: [],
    description: [],
    meta: [],
    trailing: [],
  }

  /** Where the item leads when clicked, when it leads anywhere. */
  #click: LinkTarget<Linkable, Row> | undefined

  /** The item's controls, in the order they render. */
  #actions: TargetBuilderContract<Row>[] = []

  /**
   * Sets the fields, keyed by the position they fill. A position takes one
   * field or several. `title` is required. `leading` and `trailing` take at
   * most a stacked pair, `meta` at most four; the limits are checked when
   * the item is built. This replaces every position.
   */
  setFields(fields: ListItemFieldsInput<Row>) {
    for (const position of POSITIONS) {
      const input = fields[position]
      this.#fields[position] =
        input === undefined
          ? []
          : ([...(Array.isArray(input) ? input : [input])] as FieldBuilderContract<
              string,
              unknown,
              never
            >[])
    }

    return this
  }

  /** Sets where the item leads when it is clicked. */
  onClick(target: LinkTarget<Linkable, Row>) {
    this.#click = target
    return this
  }

  /** Sets the item's controls in the order they render. This replaces them. */
  setActions(targets: TargetBuilderContract<Row>[]) {
    this.#actions = [...targets]
    return this
  }

  /**
   * Builds the item. The title is required, and the bounded positions are
   * checked against their limits. Each field builds its node and reads its
   * value from the row ([[0131]]); the entry carries both. A field whose
   * value could not be built is left out of its position. Each target's
   * two halves are joined, the way an action bar joins them, and carried
   * in full ([[0161]]).
   */
  [TO_NODE](ctx: RequestContext, { row, index, onDefect }: ItemEmit<Row>): ListItem {
    if (this.#fields.title.length === 0) {
      throw new E_LIST_WITHOUT_TITLE()
    }

    for (const [position, limit] of Object.entries(LIMITS) as [Position, number][]) {
      if (this.#fields[position].length > limit) {
        throw new E_LIST_POSITION_OVERFULL([position, limit])
      }
    }

    const item: ListItem = { title: [] }

    for (const position of POSITIONS) {
      const builders = this.#fields[position]
      if (builders.length === 0) {
        continue
      }

      const entries: ListEntry[] = []
      for (const builder of builders) {
        const field = builder[TO_NODE](ctx)
        const reportField: ReportDefect = (reason) => {
          onDefect({
            index,
            field: field.name,
            kind: field.kind,
            value: readRecordValue(row, field.name),
            reason,
          })
          return undefined
        }

        const value = builder[VALUE_FOR](row as never, field, reportField)
        if (value !== undefined) {
          entries.push({ field, value })
        }
      }

      if (entries.length > 0 || position === 'title') {
        item[position] = entries
      }
    }

    const report: ReportDefect = (reason) => {
      onDefect({ index, reason })
      return undefined
    }

    if (this.#click !== undefined) {
      item.click = { ...this.#click[TO_NODE](), ...this.#click.valueFor(row) }
    }

    const actions = this.#actions
      .map((target) => {
        const value = target[VALUE_FOR](row, report, {
          ctx,
          onDefect: (defect) => onDefect({ ...defect, index }),
          requireLabel: true,
          repeated: true,
        })
        if (value === undefined) {
          return undefined
        }

        return completeTarget(() => target[TO_NODE](ctx), value)
      })
      .filter((target): target is Target => target !== undefined)
    if (actions.length > 0) {
      item.actions = actions
    }

    return item
  }
}

/**
 * Builds the item list node: rows that each describe themselves
 * ([[0161]]). The rows come first, through `list(data, callback)`, so the
 * callback knows the row type ([[0127]]). The callback runs once per row
 * with a fresh item, and the node carries what each item built. The node
 * holds no fields and no target registry.
 */
export class ItemListBuilder<
  Row extends RecordLike = RecordLike,
> implements Nodeable<ItemListNode> {
  /** The rows to show. */
  #data: Row[]

  /** Describes one row through its item. */
  #configure: (item: ListItemBuilder<Row>, row: Row) => void

  /** How tight the rows are, when the list chose. */
  #density: ListDensity | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** The paginator binding this list pages through, when one was placed. */
  #paginator: StateBinding<Paginator> | undefined

  /** The row count the resolver reported, when it reported one. */
  #total: number | undefined

  /** Takes the rows and the callback that describes each. Use `list()` rather than constructing directly. */
  constructor(data: Row[], configure: (item: ListItemBuilder<Row>, row: Row) => void) {
    this.#data = data
    this.#configure = configure
  }

  /** Sets how tight the rows are. `compact` drops the description line. */
  setDensity(density: ListDensity) {
    this.#density = density
    return this
  }

  /**
   * Sets what happens to a value that could not be remapped. The default
   * warns on the console; a reporter may throw instead to fail loudly in
   * development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Places pagination on this list, from the binding its scope minted. The
   * current page is URL state the client reads itself ([[0141]]). The total
   * comes from the resolver's own query.
   */
  setPaginator(binding: StateBinding<Paginator>, options: { total?: number } = {}) {
    this.#paginator = binding
    this.#total = options.total
    return this
  }

  /** Builds the item list node: one item per row, each built by the callback. */
  [TO_NODE](ctx: RequestContext): ItemListNode {
    const data = this.#data.map((row, index) => {
      const item = new ListItemBuilder<Row>()
      this.#configure(item, row)
      return item[TO_NODE](ctx, { row, index, onDefect: this.#onDefect })
    })

    const pagination = this.#paginator && {
      pagination: {
        ...toStateAddress(this.#paginator, ctx),
        param: this.#paginator.atom.param(),
        perPage: this.#paginator.atom.perPage(),
        ...(this.#total !== undefined && { total: this.#total }),
      },
    }

    return {
      kind: 'item-list',
      ...(this.#density !== undefined && { density: this.#density }),
      data,
      ...pagination,
    } satisfies ItemListNode
  }
}
