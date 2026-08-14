/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FILTER_NAME, PARSE } from './symbols.ts'
import { E_DUPLICATE_FILTER, E_INVALID_FILTER_NAME, E_UNKNOWN_FILTER } from './errors.ts'
import type {
  ExtractFilterNames,
  FilterBuilderContract,
  ExtractFilterByName,
  ParseFilters,
} from './types.ts'

/**
 * The declared filters as one object — what `defineFilters` returns, the way
 * `defineResource` returns a `Resource`. A view or zone receives it through
 * its options; that binding is what gives the declaration a namespace, since
 * one instance can be bound to a view and a zone at the same time and holds
 * no namespace of its own.
 */
export class FilterBar<
  Filters extends readonly FilterBuilderContract<string>[] =
    readonly FilterBuilderContract<string>[],
> {
  /** The declared filter builders, keyed by filter name. */
  #filters: Map<string, FilterBuilderContract<string>>

  /** The declared filter builders, in control order. */
  #list: Filters

  /**
   * Takes the declared filters, refusing two under one name and refusing a
   * name outside the URL format's alphabet ([[0111]]). A filter's name is
   * its key in the owning namespace: two filters claiming one name would
   * overwrite each other, and a special character would corrupt the query
   * string at the source.
   */
  constructor(filters: Filters) {
    this.#list = filters
    this.#filters = new Map()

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
   * The declared filter names, in control order — what the view definition
   * reserves against zone names ([[0110]]).
   */
  names(): string[] {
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
   * Parses one namespace's raw values into the declared shape: one key per
   * filter, each kind parsing its own value. The values are transport data,
   * so they arrive untyped and each kind runs its own checks. A filter the
   * values carry nothing for parses to `undefined`, and so does one whose
   * value the kind dropped as invalid — the page renders either way.
   */
  parse(values: Record<string, unknown>): ParseFilters<Filters> {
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
 */
export function defineFilters<const Filters extends readonly FilterBuilderContract<string>[]>(
  filters: Filters
): FilterBar<Filters> {
  return new FilterBar<Filters>(filters)
}
