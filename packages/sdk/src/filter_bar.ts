/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SearchValues } from '@backlit/contract'

import { APPLY, FILTER_NAME, KEYWORD, PARSE } from './symbols.ts'
import { E_DUPLICATE_FILTER, E_INVALID_FILTER_NAME, E_UNKNOWN_FILTER } from './errors.ts'
import type {
  ApplyCallback,
  ExtractFilterNames,
  FilterBuilderContract,
  ExtractFilterByName,
  ParseFilters,
  StateAtomContract,
} from './types.ts'

/**
 * The filters state atom — what `defineFilters` returns, the way
 * `defineResource` returns a `Resource`. A view or zone registers it
 * ([[0123]]); that binding is what gives the declaration a scope, since one
 * instance can register on a view and a zone at the same time and holds no
 * scope of its own.
 *
 * Its values live under the `f` keyword ([[0124]]): `f[status]=active` at
 * the view scope, `f[orders][status]=paid` under a zone.
 */
export class FilterBar<
  Filters extends readonly FilterBuilderContract<string>[] =
    readonly FilterBuilderContract<string>[],
  Apply extends ApplyCallback<ParseFilters<Filters>, any, any[]> | undefined =
    ApplyCallback<ParseFilters<Filters>, any, any[]> | undefined,
> implements StateAtomContract<ParseFilters<Filters>> {
  /** The filters kind's frozen root keyword ([[0124]]). */
  readonly [KEYWORD] = 'f'

  /** Changing a filter changes the result set ([[0126]]). */
  readonly definesResult = true

  /** A filter value is valid against any result set ([[0126]]). */
  readonly dependsOnResult = false

  /** The callback that changes the parsed values into a query ([[0194]]). */
  readonly [APPLY]: Apply

  /** The declared filter builders, keyed by filter name. */
  #filters: Map<string, FilterBuilderContract<string>>

  /** The declared filter builders, in control order. */
  #list: Filters

  /**
   * Takes the declared filters, refusing two under one name and refusing a
   * name outside the URL format's alphabet ([[0111]]). A filter's name is
   * its key in the owning scope: two filters claiming one name would
   * overwrite each other, and a special character would corrupt the query
   * string at the source.
   */
  constructor(filters: Filters, apply: Apply) {
    this.#list = filters
    this.#filters = new Map()
    this[APPLY] = apply

    for (const filter of filters) {
      const name = filter[FILTER_NAME]

      if (!/^[A-Za-z0-9_-]+$/.test(name)) {
        throw new E_INVALID_FILTER_NAME([name])
      }

      if (this.#filters.has(name)) {
        throw new E_DUPLICATE_FILTER([name])
      }

      this.#filters.set(name, filter)
    }
  }

  /**
   * The declared field names, in control order — what registration checks
   * against zone names and against the scope's other atoms of this kind
   * ([[0124]]).
   */
  fieldNames(): string[] {
    return [...this.#filters.keys()]
  }

  /**
   * The declared filters, in the order their controls render.
   */
  list(): Filters {
    return this.#list
  }

  /**
   * Returns one named filter. Only names this declaration has will compile.
   */
  get<Name extends ExtractFilterNames<Filters>>(name: Name): ExtractFilterByName<Filters, Name> {
    const filter = this.#filters.get(name)

    if (!filter) {
      throw new E_UNKNOWN_FILTER([name])
    }

    return filter as ExtractFilterByName<Filters, Name>
  }

  /**
   * Parses one scope's raw values into the declared shape: one key per
   * filter, each kind parsing its own value ([[0123]]). The values are
   * transport data, so they arrive untyped and each kind runs its own
   * checks. A filter the values carry nothing for parses to `undefined`,
   * and so does one whose value the kind dropped as invalid — the page
   * renders either way.
   */
  [PARSE](values: SearchValues): ParseFilters<Filters> {
    const parsed: Record<string, unknown> = {}

    for (const filter of this.#list) {
      const raw = values[filter[FILTER_NAME]]
      parsed[filter[FILTER_NAME]] = raw === undefined ? undefined : filter[PARSE](raw)
    }

    return parsed as ParseFilters<Filters>
  }
}

/**
 * Defines a filter bar from the declared filters. The duplicate-name check
 * runs here, once, when the module declaring the filters loads.
 *
 * The optional callback changes the parsed values into a query ([[0194]]).
 * It receives every value of the group, `undefined` for a filter that is
 * not applied, and the accumulator the author annotates.
 *
 * ```ts
 * const listFilters = defineFilters(
 *   [filters.text('search'), filters.select('stage', dealStage.options)],
 *   (values, where: Prisma.DealWhereInput) => ({
 *     ...where,
 *     ...(values.stage && { stage: { in: values.stage } }),
 *   })
 * )
 * ```
 */
export function defineFilters<const Filters extends readonly FilterBuilderContract<string>[]>(
  filters: Filters
): FilterBar<Filters, undefined>
export function defineFilters<
  const Filters extends readonly FilterBuilderContract<string>[],
  Acc,
  Extra extends unknown[] = [],
  Out = Acc,
>(
  filters: Filters,
  apply: ApplyCallback<ParseFilters<Filters>, Acc, Extra, Out>
): FilterBar<Filters, ApplyCallback<ParseFilters<Filters>, Acc, Extra, Out>>
export function defineFilters(
  filters: readonly FilterBuilderContract<string>[],
  apply?: ApplyCallback<ParseFilters<readonly FilterBuilderContract<string>[]>, unknown, unknown[]>
) {
  return new FilterBar(filters, apply)
}
