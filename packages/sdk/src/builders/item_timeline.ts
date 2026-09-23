/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ItemTimelineNode,
  ListDensity,
  ListEntry,
  Target,
  TimelineItem,
} from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import { completeTarget, readRecordValue, toStateAddress } from '../utils.ts'
import type { Paginator } from '../paginator.ts'
import type { LinkTarget } from './link_target.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import type { RequestContext } from '../request_context.ts'
import {
  E_TIMELINE_POSITION_OVERFULL,
  E_TIMELINE_WITHOUT_TIME,
  E_TIMELINE_WITHOUT_TITLE,
} from '../errors.ts'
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

/** The name of one position on a timeline item. */
type Position = 'marker' | 'time' | 'title' | 'description' | 'meta' | 'body'

/** The positions in the order they render. */
const POSITIONS: Position[] = ['marker', 'time', 'title', 'description', 'meta', 'body']

/** How many entries each bounded position draws. */
const LIMITS: Partial<Record<Position, number>> = {
  marker: 1,
  time: 1,
  meta: 4,
  body: 1,
}

/** One field or several, as every position accepts them. */
type PositionInput<Row> =
  FieldBuilderContract<string, unknown, Row> | readonly FieldBuilderContract<string, unknown, Row>[]

/**
 * The fields of one item, keyed by the position they fill. An optional
 * position accepts `undefined` in place, so a branch per row can leave a
 * position out with one expression.
 */
export type TimelineItemFieldsInput<Row> = {
  marker?: FieldBuilderContract<string, unknown, Row> | undefined
  time: FieldBuilderContract<string, unknown, Row>
  title: PositionInput<Row>
  description?: PositionInput<Row> | undefined
  meta?: PositionInput<Row> | undefined
  body?: FieldBuilderContract<string, unknown, Row> | undefined
}

/** What the builder needs to emit one item: its row, its index, and where defects go. */
type ItemEmit<Row> = {
  row: Row
  index: number
  onDefect: DefectReporter
}

/**
 * Configures one item of an item timeline ([[0162]]). The callback given to
 * `timeline(rows, callback)` receives one per row, with the row beside it,
 * and describes that row on its own: which fields fill its positions,
 * where it leads, and which controls it offers. Nothing configured here is
 * shared with another item.
 *
 * The methods mirror the record timeline's, so the two modes read alike.
 */
export class TimelineItemBuilder<Row extends RecordLike = RecordLike> {
  /** The fields each position draws, in the order they render. */
  #fields: Record<Position, FieldBuilderContract<string, unknown, never>[]> = {
    marker: [],
    time: [],
    title: [],
    description: [],
    meta: [],
    body: [],
  }

  /** Where the item leads when clicked, when it leads anywhere. */
  #click: LinkTarget<Linkable, Row> | undefined

  /** The item's controls, in the order they render. */
  #actions: TargetBuilderContract<Row>[] = []

  /**
   * Sets the fields, keyed by the position they fill. `time` and `title`
   * are required. `marker`, `time`, and `body` take one field, `meta` at
   * most four; the limits are checked when the item is built. This
   * replaces every position.
   */
  setFields(fields: TimelineItemFieldsInput<Row>) {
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
   * Builds the item. The time and the title are required, and the bounded
   * positions are checked against their limits. Each field builds its node
   * and reads its value from the row ([[0131]]); the entry carries both. A
   * field whose value could not be built is left out of its position. Each
   * target's two halves are joined, the way an action bar joins them, and
   * carried in full ([[0162]]).
   */
  [TO_NODE](ctx: RequestContext, { row, index, onDefect }: ItemEmit<Row>): TimelineItem {
    if (this.#fields.time.length === 0) {
      throw new E_TIMELINE_WITHOUT_TIME()
    }

    if (this.#fields.title.length === 0) {
      throw new E_TIMELINE_WITHOUT_TITLE()
    }

    for (const [position, limit] of Object.entries(LIMITS) as [Position, number][]) {
      if (this.#fields[position].length > limit) {
        throw new E_TIMELINE_POSITION_OVERFULL([position, limit])
      }
    }

    const item: TimelineItem = { time: [], title: [] }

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

      if (entries.length > 0 || position === 'time' || position === 'title') {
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
 * Builds the item timeline node: events that each describe themselves
 * ([[0162]]). The rows come first, through `timeline(data, callback)`, so
 * the callback knows the row type ([[0127]]). The callback runs once per
 * row with a fresh item, and the node carries what each item built. The
 * node holds no fields and no target registry.
 */
export class ItemTimelineBuilder<
  Row extends RecordLike = RecordLike,
> implements Nodeable<ItemTimelineNode> {
  /** The rows to show. */
  #data: Row[]

  /** Describes one row through its item. */
  #configure: (item: TimelineItemBuilder<Row>, row: Row) => void

  /** How tight the rows are, when the timeline chose. */
  #density: ListDensity | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** The paginator binding this timeline pages through, when one was placed. */
  #paginator: StateBinding<Paginator> | undefined

  /** The row count the resolver reported, when it reported one. */
  #total: number | undefined

  /** Takes the rows and the callback that describes each. Use `timeline()` rather than constructing directly. */
  constructor(data: Row[], configure: (item: TimelineItemBuilder<Row>, row: Row) => void) {
    this.#data = data
    this.#configure = configure
  }

  /** Sets how tight the rows are. `compact` drops the description and the body. */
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
   * Places pagination on this timeline, from the binding its scope minted.
   * The current page is URL state the client reads itself ([[0141]]). The
   * total comes from the resolver's own query.
   */
  setPaginator(binding: StateBinding<Paginator>, options: { total?: number } = {}) {
    this.#paginator = binding
    this.#total = options.total
    return this
  }

  /** Builds the item timeline node: one item per row, each built by the callback. */
  [TO_NODE](ctx: RequestContext): ItemTimelineNode {
    const data = this.#data.map((row, index) => {
      const item = new TimelineItemBuilder<Row>()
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
      kind: 'item-timeline',
      ...(this.#density !== undefined && { density: this.#density }),
      data,
      ...pagination,
    } satisfies ItemTimelineNode
  }
}
