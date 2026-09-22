/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SearchValues } from '@backlit/contract'

import { APPLY, KEYWORD, PARSE } from './symbols.ts'
import { E_INVALID_STATE_FIELD_NAME } from './errors.ts'
import type { ApplyCallback, PaginatorState, StateAtomContract } from './types.ts'

/**
 * The pagination state atom — what `definePaginator` returns, the way
 * `defineFilters` returns a `FilterBar`. A view or zone registers it
 * ([[0123]]); that binding is what gives the definition a scope, since one
 * instance can register on a view and a zone at the same time and holds no
 * scope of its own.
 *
 * Its values live under the `p` keyword ([[0124]]): `p[page]=2` at the view
 * scope, `p[orders][page]=2` under a zone.
 */
export class Paginator<
  Apply extends ApplyCallback<PaginatorState, any, any[]> | undefined =
    ApplyCallback<PaginatorState, any, any[]> | undefined,
> implements StateAtomContract<PaginatorState> {
  /** The paginator kind's frozen root keyword ([[0124]]). */
  readonly [KEYWORD] = 'p'

  /** A page number selects a slice, never different rows ([[0126]]). */
  readonly definesResult = false

  /** A page number is a position inside one result set ([[0126]]). */
  readonly dependsOnResult = true

  /** The callback that changes the page into a limit and an offset ([[0194]]). */
  readonly [APPLY]: Apply

  /** How many rows one page shows; configuration, never read from the URL. */
  #perPage: number

  /** The field the page number travels under; `page` unless renamed. */
  #param: string

  /**
   * Takes the page size and the field name, refusing a name outside the URL
   * format's alphabet ([[0111]]). The name is the atom's key in the owning
   * scope: a special character would corrupt the query string at the source.
   */
  constructor(options: { perPage: number; param?: string }, apply: Apply) {
    const param = options.param ?? 'page'

    if (!/^[A-Za-z0-9_-]+$/.test(param)) {
      throw new E_INVALID_STATE_FIELD_NAME([param])
    }

    this.#perPage = options.perPage
    this.#param = param
    this[APPLY] = apply
  }

  /**
   * The declared field names — what registration checks against zone names
   * and against the scope's other atoms of this kind ([[0124]]).
   */
  fieldNames(): string[] {
    return [this.#param]
  }

  /** The field the page number travels under — what the table node carries. */
  param(): string {
    return this.#param
  }

  /** How many rows one page shows — what the table node carries. */
  perPage(): number {
    return this.#perPage
  }

  /**
   * Parses one scope's raw values into the pagination state. The values are
   * transport data, so anything but a whole number of one or more parses to
   * page one — a shared link with a stale value must still render the page.
   * A repeated key arrives as an array and parses to page one the same way.
   */
  [PARSE](values: SearchValues): PaginatorState {
    const raw = values[this.#param]
    const page = typeof raw === 'string' ? Number(raw) : Number.NaN

    return {
      page: Number.isInteger(page) && page >= 1 ? page : 1,
      perPage: this.#perPage,
    }
  }
}

/**
 * Defines a paginator from its page size, with the page field renamed when
 * two paginators share one scope ([[0124]]).
 *
 * ```ts
 * const paginator = definePaginator({ perPage: 50 })
 * const customersPaginator = definePaginator({ perPage: 20, param: 'customers_page' })
 * ```
 *
 * The optional callback changes the page into a limit and an offset
 * ([[0194]]). It applies to the rows query only. The count query is the
 * author's, on the accumulator before the sorter and the paginator.
 *
 * ```ts
 * const paginator = definePaginator({ perPage: 50 }, (page, args: FindManyArgs) => ({
 *   ...args,
 *   skip: (page.page - 1) * page.perPage,
 *   take: page.perPage,
 * }))
 * ```
 */
export function definePaginator(options: { perPage: number; param?: string }): Paginator<undefined>
export function definePaginator<Acc, Extra extends unknown[] = [], Out = Acc>(
  options: { perPage: number; param?: string },
  apply: ApplyCallback<PaginatorState, Acc, Extra, Out>
): Paginator<ApplyCallback<PaginatorState, Acc, Extra, Out>>
export function definePaginator(
  options: { perPage: number; param?: string },
  apply?: ApplyCallback<PaginatorState, unknown, unknown[]>
) {
  return new Paginator(options, apply)
}
