/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  LinkTargetValue,
  SearchParams,
  SearchValues,
  TargetMode,
  ViewTargetAddress,
} from '@backlit/contract'

import { FilterBar } from '../filter_bar.ts'
import { KEYWORD, STRINGIFY } from '../symbols.ts'
import { assertTargetArgsAreDefined } from './target_args.ts'
import { E_VIEW_TARGET_ARGS_MISMATCH, E_VIEW_TARGET_FILTER_UNKNOWN } from '../errors.ts'
import type { GetArgsFor, GetFiltersFor, Linkable, ViewTargetOptions } from '../types.ts'

/**
 * Spells the filters a target opens with as the search state of the view
 * ([[0169]]): each named filter is found among the view's filters atoms and
 * stringifies its own value under the filters keyword, at the view scope.
 * A name the view does not register is an authoring error. A value that
 * spells to nothing is left out, and nothing left is no search at all.
 */
export function searchOf(
  view: Linkable,
  filters: Record<string, unknown>
): SearchParams | undefined {
  const atoms = Object.values(view.atoms ?? {}).filter(
    (atom): atom is FilterBar => atom instanceof FilterBar
  )
  const values: SearchValues = {}
  let keyword: string | undefined

  for (const [name, value] of Object.entries(filters)) {
    if (value === undefined) {
      continue
    }

    const atom = atoms.find((candidate) => candidate.fieldNames().includes(name))
    if (atom === undefined) {
      throw new E_VIEW_TARGET_FILTER_UNKNOWN([view.resource, view.name, name])
    }

    const spelled = atom.get(name)[STRINGIFY](value)
    if (spelled === '' || (Array.isArray(spelled) && spelled.length === 0)) {
      continue
    }

    values[name] = spelled
    keyword = atom[KEYWORD]
  }

  return keyword === undefined ? undefined : { [keyword]: values }
}

/** Owns the address, the args, and the filters that link and visit targets share. */
export class ViewTargetReference<View extends Linkable = Linkable, Row = unknown> {
  #source: () => View
  #args: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>) | undefined
  #mode: TargetMode | undefined
  #filters: ViewTargetOptions<View, Row>['filters']

  constructor(
    source: () => View,
    args?: GetArgsFor<View['params']> | ((record: Row) => GetArgsFor<View['params']>),
    options: ViewTargetOptions<View, Row> = {}
  ) {
    this.#source = source
    this.#args = args
    this.#mode = options.mode
    this.#filters = options.filters
  }

  address(): ViewTargetAddress {
    const view = this.#source()

    return {
      resource: view.resource,
      view: view.name,
      ...(this.#mode !== undefined && this.#mode !== 'page' && { mode: this.#mode }),
    }
  }

  /**
   * Completes the address for one record. A caller that resolved the
   * filters itself, the visit control from its presentation, passes them
   * in; the link reads its own.
   */
  valueFor(record: Row, filters?: GetFiltersFor<View>): LinkTargetValue {
    const view = this.#source()
    const args = typeof this.#args === 'function' ? this.#args(record) : this.#args
    const received = args?.length ?? 0
    if (received !== view.params.length) {
      throw new E_VIEW_TARGET_ARGS_MISMATCH([
        view.resource,
        view.name,
        view.params.length,
        received,
      ])
    }
    assertTargetArgsAreDefined(view.resource, view.name, args)

    const configured = filters ?? this.#filters
    const resolved =
      typeof configured === 'function'
        ? (configured as (record: Row) => GetFiltersFor<View>)(record)
        : configured
    const search =
      resolved === undefined ? undefined : searchOf(view, resolved as Record<string, unknown>)

    return {
      ...(args !== undefined && args.length > 0 && { args: [...args] }),
      ...(search !== undefined && { search }),
    }
  }
}
