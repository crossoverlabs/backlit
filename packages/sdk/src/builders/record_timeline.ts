/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ActionTargetValue,
  Field,
  ListDensity,
  RecordTimelineFields,
  RecordTimelineNode,
  RecordTimelineRow,
  TargetDefinition,
} from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { Sorter } from '../sorter.ts'
import { readRecordValue, toStateAddress } from '../utils.ts'
import type { Paginator } from '../paginator.ts'
import { type LinkTarget } from './link_target.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import type { RequestContext } from '../request_context.ts'
import {
  E_MIXED_STATE_SCOPES,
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

/** The name of one position on a timeline row. */
type Position = keyof RecordTimelineFields

/** The positions in the order they render. */
const POSITIONS: Position[] = ['marker', 'time', 'title', 'description', 'meta', 'body']

/** How many fields each bounded position draws. */
const LIMITS: Partial<Record<Position, number>> = {
  marker: 1,
  time: 1,
  meta: 4,
  body: 1,
}

/** One field or several, as every position accepts them. */
type PositionInput<Row> =
  FieldBuilderContract<string, unknown, Row> | readonly FieldBuilderContract<string, unknown, Row>[]

/** The fields of a record timeline, keyed by the position they fill. */
export type RecordTimelineFieldsInput<Row> = {
  marker?: FieldBuilderContract<string, unknown, Row>
  time: FieldBuilderContract<string, unknown, Row>
  title: PositionInput<Row>
  description?: PositionInput<Row>
  meta?: PositionInput<Row>
  body?: FieldBuilderContract<string, unknown, Row>
}

/**
 * Builds the record timeline node: events read through six positions on a
 * rail. Each position holds the fields it draws; the row carries each
 * field's value once, under its name, built through the field's own kind
 * ([[0131]]).
 *
 * The rows come first, through `timeline(data)`, so every callback knows
 * the row type ([[0127]]). Use `timeline()` rather than constructing
 * directly. A row click attaches navigation to the row. Row actions define
 * their own controls. Their stable nodes share the `targets` registry, and
 * each per-record half stays on its row ([[0155]], [[0157]]). The registry
 * and the row values are built the way the record list builds them; the
 * code is the timeline's own, so each block can change alone.
 */
export class RecordTimelineBuilder<
  Row extends RecordLike = RecordLike,
> implements Nodeable<RecordTimelineNode> {
  /** The rows to show, each keyed by field name. */
  #data: Row[]

  /** The fields each position draws, in the order they render. */
  #fields: Record<Position, FieldBuilderContract<string, unknown, never>[]> = {
    marker: [],
    time: [],
    title: [],
    description: [],
    meta: [],
    body: [],
  }

  /** How tight the rows are, when the timeline chose. */
  #density: ListDensity | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Where a clicked row leads, when the timeline declares one. */
  #rowClick: LinkTarget<Linkable, Row> | undefined

  /** The row's targets, in the order they render, when the timeline declares any. */
  #rowActions: TargetBuilderContract<Row>[] = []

  /** The paginator binding this timeline pages through, when one was placed. */
  #paginator: StateBinding<Paginator> | undefined

  /** The row count the resolver reported, when it reported one. */
  #total: number | undefined

  /** The sorter binding this timeline sorts through, when one was placed. */
  #sorter: StateBinding<Sorter> | undefined

  /** Takes the rows to show. Use `timeline()` rather than constructing directly. */
  constructor(data: Row[]) {
    this.#data = data
  }

  /**
   * Sets the fields, keyed by the position they fill. `time` and `title`
   * are required. `marker`, `time`, and `body` take one field, `meta` at
   * most four; the limits are checked when the node is built. This
   * replaces every position, so calling it twice keeps only the second set.
   */
  setFields(fields: RecordTimelineFieldsInput<Row>) {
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

  /** Sets how tight the rows are. `compact` drops the description and the body. */
  setDensity(density: ListDensity) {
    this.#density = density
    return this
  }

  /**
   * Sets where a clicked row leads. The link decorates the row and reads
   * its args from each row at emit ([[0157]]).
   */
  onRowClick(target: LinkTarget<Linkable, Row>) {
    this.#rowClick = target
    return this
  }

  /**
   * Sets the row's standalone controls in the order they render. Each is
   * declared once; its row members are read from each row at emit
   * ([[0155]]). This replaces the controls.
   */
  setRowActions(targets: TargetBuilderContract<Row>[]) {
    this.#rowActions = [...targets]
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

  /**
   * Places sorting on this timeline, from the binding its scope minted. The
   * columns come from the atom's declaration; the applied sort is URL state
   * the client reads itself ([[0141]]).
   */
  setSorter(binding: StateBinding<Sorter>) {
    this.#sorter = binding
    return this
  }

  /**
   * Builds the record timeline node. The time and the title are required,
   * and the bounded positions are checked against their limits, all at
   * build so a wrong timeline fails when the page is opened in development
   * and not on a viewer's screen.
   *
   * A field named at two positions builds its value once, through the first
   * builder that names it. Each position then draws that value through its
   * own field node. Only the named fields are read, so nothing undeclared
   * travels ([[0127]]).
   *
   * The targets registry is built here ([[0129]]): each declared target's
   * node is hoisted once, one member per distinct identity, and every row
   * carries the per-record halves that resolved for it. A sorter and a
   * paginator with different scopes are refused ([[0126]]).
   */
  [TO_NODE](ctx: RequestContext): RecordTimelineNode {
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

    if (
      this.#paginator !== undefined &&
      this.#sorter !== undefined &&
      this.#paginator.zone !== this.#sorter.zone
    ) {
      throw new E_MIXED_STATE_SCOPES([
        this.#sorter.zone ?? 'the view',
        this.#paginator.zone ?? 'the view',
      ])
    }

    const fields: RecordTimelineFields = { time: [], title: [] }
    const readers: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[] = []

    for (const position of POSITIONS) {
      const builders = this.#fields[position]
      if (builders.length === 0) {
        continue
      }

      fields[position] = builders.map((builder) => {
        const node = builder[TO_NODE](ctx)

        // The first builder that names a field reads its value; a later one
        // at another position draws the same value through its own node.
        if (!readers.some((reader) => reader.node.name === node.name)) {
          readers.push({ builder, node })
        }

        return node
      })
    }

    const registry: TargetDefinition[] = []
    const indexes = new Map<string, number>()
    const register = (node: TargetDefinition) => {
      const key = JSON.stringify(node)

      let index = indexes.get(key)
      if (index === undefined) {
        index = registry.push(node) - 1
        indexes.set(key, index)
      }

      return index
    }
    const clickNode = this.#rowClick?.[TO_NODE]()
    const click =
      clickNode === undefined ? undefined : { node: clickNode, index: register(clickNode) }
    const actions = this.#rowActions.map((target) => {
      let targetNode: TargetDefinition | undefined
      return { target, node: () => (targetNode ??= target[TO_NODE](ctx)) }
    })

    const data = this.#data.map((row, index) => {
      const remappedRow: RecordTimelineRow = {}

      for (const { builder, node } of readers) {
        const reportField: ReportDefect = (reason) => {
          this.#onDefect({
            index,
            field: node.name,
            kind: node.kind,
            value: readRecordValue(row, node.name),
            reason,
          })
          return undefined
        }

        const value = builder[VALUE_FOR](row as never, node, reportField)
        if (value !== undefined) {
          remappedRow[node.name] = value
        }
      }

      const onDefect: DefectReporter = (defect) => {
        this.#onDefect({ ...defect, index })
      }
      const report: ReportDefect = (reason) => {
        onDefect({ reason })
        return undefined
      }

      if (click !== undefined) {
        const value = this.#rowClick!.valueFor(row)
        remappedRow.$click = { target: click.index, ...value }
      }

      const values = actions
        .map(({ target, node }): NonNullable<RecordTimelineRow['$actions']>[number] | undefined => {
          const value = target[VALUE_FOR](row, report, {
            ctx,
            onDefect,
            requireLabel: true,
            repeated: true,
          })
          if (value === undefined) {
            return undefined
          }

          if ('disabled' in value && value.disabled === true) {
            return value as ActionTargetValue & { disabled: true }
          }

          const at = register(node())
          return { target: at, ...value }
        })
        .filter(
          (value): value is NonNullable<RecordTimelineRow['$actions']>[number] =>
            value !== undefined
        )
      if (values.length > 0) {
        remappedRow.$actions = values
      }

      return remappedRow
    })

    const pagination = this.#paginator && {
      pagination: {
        ...toStateAddress(this.#paginator, ctx),
        param: this.#paginator.atom.param(),
        perPage: this.#paginator.atom.perPage(),
        ...(this.#total !== undefined && { total: this.#total }),
      },
    }

    const sorting = this.#sorter && {
      sorting: {
        ...toStateAddress(this.#sorter, ctx),
        param: this.#sorter.atom.param(),
        columns: [...this.#sorter.atom.columns()],
      },
    }

    return {
      kind: 'record-timeline',
      fields,
      ...(this.#density !== undefined && { density: this.#density }),
      ...(registry.length > 0 && { targets: registry }),
      data,
      ...pagination,
      ...sorting,
    } satisfies RecordTimelineNode
  }
}
