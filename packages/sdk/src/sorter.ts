/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SearchValues } from '@backlit/contract'

import { APPLY, FIELD_NAME, KEYWORD, PARSE } from './symbols.ts'
import {
  E_DUPLICATE_SORT_COLUMN,
  E_EMPTY_SORT_COLUMNS,
  E_INVALID_SORT_COLUMN,
  E_INVALID_STATE_FIELD_NAME,
} from './errors.ts'
import type {
  ApplyCallback,
  ExtractFieldNames,
  FieldBuilderContract,
  SorterState,
  StateAtomContract,
} from './types.ts'

/**
 * The sorting state atom — what `defineSorter` returns, the way
 * `defineFilters` returns a `FilterBar`. A view or zone registers it
 * ([[0123]]); that binding is what gives the definition a scope, since one
 * instance can register on a view and a zone at the same time and holds no
 * scope of its own.
 *
 * Its value lives under the `s` keyword in the JSON:API form ([[0125]]):
 * `s[by]=-created,title` at the view scope, `s[orders][by]=name` under a
 * zone. Position gives priority, and a `-` prefix means descending.
 */
export class Sorter<
  Columns extends readonly string[] = readonly string[],
  Apply extends ApplyCallback<SorterState<Columns>, any, any[]> | undefined =
    ApplyCallback<SorterState<Columns>, any, any[]> | undefined,
> implements StateAtomContract<SorterState<Columns>> {
  /** The sorter kind's frozen root keyword ([[0124]]). */
  readonly [KEYWORD] = 's'

  /** Reordering makes a position stale, so a sort changes the result ([[0126]]). */
  readonly definesResult = true

  /** A sort order is a preference, not a position ([[0126]]). */
  readonly dependsOnResult = false

  /** The callback that changes the applied sorts into an order ([[0194]]). */
  readonly [APPLY]: Apply

  /** The sortable columns; the parse drops any column outside this list. */
  #columns: Set<string>

  /** The field the sort value travels under; `by` unless renamed. */
  #param: string

  /**
   * Takes the sortable columns as field declarations and the field name.
   * A column is the declared field's name, so a sorter cannot name a field
   * that does not exist. The field name keeps to the URL format's alphabet
   * ([[0111]]). A column must not start with `-` or contain a comma — the
   * value's own syntax ([[0125]]) reserves both. The list holds at least
   * one column, each declared one time.
   */
  constructor(
    options: {
      columns: readonly FieldBuilderContract<string, unknown, never>[]
      param?: string
    },
    apply: Apply
  ) {
    this[APPLY] = apply
    const param = options.param ?? 'by'

    if (!/^[A-Za-z0-9_-]+$/.test(param)) {
      throw new E_INVALID_STATE_FIELD_NAME([param])
    }

    if (options.columns.length === 0) {
      throw new E_EMPTY_SORT_COLUMNS([])
    }

    const columns = new Set<string>()

    for (const field of options.columns) {
      const column = field[FIELD_NAME]

      if (column.startsWith('-') || column.includes(',')) {
        throw new E_INVALID_SORT_COLUMN([column])
      }

      if (columns.has(column)) {
        throw new E_DUPLICATE_SORT_COLUMN([column])
      }

      columns.add(column)
    }

    this.#columns = columns
    this.#param = param
  }

  /**
   * The declared field names — what registration checks against zone names
   * and against the scope's other atoms of this kind ([[0124]]).
   */
  fieldNames(): string[] {
    return [this.#param]
  }

  /** The field the sort value travels under — what the table node carries. */
  param(): string {
    return this.#param
  }

  /**
   * The sortable columns, in declared order — what the table node carries
   * for the client to match against its field names.
   */
  columns(): Columns {
    return [...this.#columns] as unknown as Columns
  }

  /**
   * Parses one scope's raw value into the sort list, in priority order. The
   * value is transport data: a repeated key, an undeclared column, or an
   * empty entry drops out, and what remains still renders — a shared link
   * with a stale column must still render the page. A column that appears
   * twice keeps its first entry, since one column cannot sort two ways.
   */
  [PARSE](values: SearchValues): SorterState<Columns> {
    const raw = values[this.#param]

    if (typeof raw !== 'string') {
      return []
    }

    const sorts: { column: string; direction: 'asc' | 'desc' }[] = []

    for (const entry of raw.split(',')) {
      const descending = entry.startsWith('-')
      const column = descending ? entry.slice(1) : entry

      if (this.#columns.has(column) && !sorts.some((sort) => sort.column === column)) {
        sorts.push({ column, direction: descending ? 'desc' : 'asc' })
      }
    }

    return sorts as SorterState<Columns>
  }
}

/**
 * Defines a sorter from the field declarations it sorts by, with the sort
 * field renamed when two sorters share one scope ([[0124]]). The column
 * names come off the declarations, so a typo or a renamed field is a type
 * error at the definition, not a header that silently stops sorting.
 *
 * ```ts
 * const sorter = defineSorter({ columns: orders.pick('created', 'title') })
 * const totalSorter = defineSorter({ columns: orders.pick('total'), param: 'orders_by' })
 * ```
 *
 * The optional callback changes the applied sorts into an order ([[0194]]).
 * It receives the sorts in priority order, an empty list when unsorted, and
 * the accumulator the author annotates. The tie breaker belongs here.
 *
 * ```ts
 * const sorter = defineSorter({ columns: orders.pick('created') }, (sorts, orderBy: OrderBy[]) => [
 *   ...sorts.map(({ column, direction }) => ({ [column]: direction })),
 *   { id: 'asc' },
 * ])
 * ```
 */
export function defineSorter<
  const Fields extends readonly FieldBuilderContract<string, unknown, never>[],
>(options: { columns: Fields; param?: string }): Sorter<ExtractFieldNames<Fields>[], undefined>
export function defineSorter<
  const Fields extends readonly FieldBuilderContract<string, unknown, never>[],
  Acc,
  Extra extends unknown[] = [],
  Out = Acc,
>(
  options: { columns: Fields; param?: string },
  apply: ApplyCallback<SorterState<ExtractFieldNames<Fields>[]>, Acc, Extra, Out>
): Sorter<
  ExtractFieldNames<Fields>[],
  ApplyCallback<SorterState<ExtractFieldNames<Fields>[]>, Acc, Extra, Out>
>
export function defineSorter(
  options: { columns: readonly FieldBuilderContract<string, unknown, never>[]; param?: string },
  apply?: ApplyCallback<SorterState, unknown, unknown[]>
) {
  return new Sorter(options, apply)
}
