/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  Tone,
  SearchParams,
  SearchValues,
  ValidationError,
  HttpErrorStatusCode,
} from '@backlit/contract'

import {
  E_ACTION_FAILED,
  E_DUPLICATE_ZONE,
  E_MISSING_PARAMS,
  E_ZONE_FILTER_COLLISION,
} from './errors.ts'

import type {
  ParamNames,
  RequestKind,
  ParseFilters,
  FiltersBinding,
  GetParamValuesFor,
  FilterBuilderContract,
  RequestContextOptions,
} from './types.ts'
import type { ViewDefinition } from './view_definition.ts'

/**
 * Reads one binding's values out of the search state: the root's plain
 * values when the binding names no zone, one zone's group when it does. An
 * absent group reads as an empty one, and every filter then parses to
 * `undefined`.
 */
function groupOf(search: SearchParams, zone: string | undefined): SearchValues {
  if (zone === undefined) {
    const values: SearchValues = {}

    for (const [key, value] of Object.entries(search)) {
      if (typeof value === 'string' || Array.isArray(value)) {
        values[key] = value
      }
    }

    return values
  }

  const group = search[zone]
  return typeof group === 'object' && !Array.isArray(group) ? group : {}
}

import {
  ErrorResponseBuilder,
  RedirectResponseBuilder,
  RefreshResponseBuilder,
  SuccessResponseBuilder,
} from './response.ts'

/** Shared state and response helpers for one request. */
export class RequestContext<
  Kind extends RequestKind = RequestKind,
  Params extends ParamNames = ParamNames,
  Data = Kind extends 'action' ? unknown : never,
  SearchQuery = Kind extends 'lookup' ? string : never,
> {
  readonly kind: Kind
  readonly resource: string
  readonly name: string
  readonly args: string[]
  readonly paramValues: GetParamValuesFor<Params>
  declare readonly searchQuery: SearchQuery

  /** The page's search state; an absent one reads as empty. */
  #search: SearchParams

  #data?: Data

  readonly #zones = new Set<string>()

  /** The root filter names, reserved against zone names ([[0110]]). */
  #rootFilterNames: ReadonlySet<string> = new Set()

  constructor(request: RequestContextOptions<Kind, Params, Data, SearchQuery>) {
    this.kind = request.kind
    this.resource = request.resource
    this.name = request.name
    this.args = request.args ?? []
    this.paramValues = request.paramValues ?? ({} as GetParamValuesFor<Params>)
    this.#search = request.search ?? {}

    if ('data' in request) {
      this.#data = request.data
    }
    if ('searchQuery' in request) {
      this.searchQuery = request.searchQuery
    }
  }

  /**
   * For an action, the payload. The kernel sets the parsed body at creation,
   * so middleware can read it. The definition replaces it with the schema's
   * validated output before the handler runs ([[0109]]), so a handler always
   * reads validated data.
   */
  get data(): Data {
    return this.#data as Data
  }

  /**
   * Fills the declared param values from the args ([[0109]]). The definition
   * calls this when its resolver runs — the kernel created the context before
   * any definition was known. Throws when the args do not cover every name.
   */
  fillParams(names: ParamNames): void {
    if (this.args.length < names.length) {
      throw new E_MISSING_PARAMS([this.resource, this.name])
    }

    Object.assign(
      this.paramValues,
      Object.fromEntries(names.map((name, index) => [name, this.args[index]]))
    )
  }

  /**
   * Replaces the payload with the schema's validated output ([[0109]]). The
   * action definition calls this after its schema passed, before the handler
   * runs.
   */
  fillData(data: Data): void {
    this.#data = data
  }

  /**
   * Parses one binding's filter values out of the search state. The binding
   * names the namespace — a zone's group, or the root — and its bar parses
   * the raw values, each kind running its own checks. A filter the state
   * carries nothing for parses to `undefined`, and the request carries every
   * namespace at all times, so any binding parses at any point:
   *
   * ```ts
   * const { status } = ctx.parseFilters(view.filters)
   * const { search } = ctx.parseFilters(queue.filters)
   * ```
   */
  parseFilters<Filters extends readonly FilterBuilderContract<string>[]>(
    binding: FiltersBinding<Filters>
  ): ParseFilters<Filters> {
    return binding.bar.parse(groupOf(this.#search, binding.zone))
  }

  /**
   * Records the root filter names ([[0110]]). The view definition calls this
   * before composition, from the bar the view received. Root values and
   * zone groups share the top level of the search state, so `register`
   * refuses a zone that uses one of these names — on every request, since
   * every zone registers on every request.
   */
  reserveFilterNames(names: Iterable<string>): void {
    this.#rootFilterNames = new Set(names)
  }

  /** Records a zone name and rejects a duplicate or reserved name. */
  register(zone: string): void {
    if (this.#rootFilterNames.has(zone)) {
      throw new E_ZONE_FILTER_COLLISION([zone])
    }

    if (this.#zones.has(zone)) {
      throw new E_DUPLICATE_ZONE([zone])
    }

    this.#zones.add(zone)
  }

  /** Rejects a request with validation errors. */
  fail(rejection: string | Record<string, string>, options?: { code?: string }): never {
    const errors: ValidationError[] =
      typeof rejection === 'string'
        ? [{ message: rejection }]
        : Object.entries(rejection).map(([path, message]) => ({ path, message }))

    const error = new E_ACTION_FAILED([`${this.resource}/${this.name}`], { cause: errors })
    if (options?.code !== undefined) {
      error.code = options.code
    }

    throw error
  }

  /** Creates a success response with one notification. */
  notify(
    notification: string | { text: string; title?: string; tone?: Tone }
  ): SuccessResponseBuilder {
    return new SuccessResponseBuilder().notify(notification)
  }

  /** Creates a type-safe redirect response to a declared view ([[0117]]). */
  redirectTo<View extends ViewDefinition<string, string, ParamNames>>(
    view: View,
    ...args: View['params'] extends infer TargetParams extends ParamNames
      ? TargetParams extends readonly []
        ? []
        : [values: { readonly [Index in keyof TargetParams]: string | number }]
      : never
  ): RedirectResponseBuilder
  /** Creates a redirect from middleware, before a resource is loaded. */
  redirectTo(
    target: { resource: string; view: string },
    args?: readonly (string | number)[]
  ): RedirectResponseBuilder
  redirectTo(
    target: ViewDefinition<string, string, ParamNames> | { resource: string; view: string },
    args?: readonly (string | number)[]
  ): RedirectResponseBuilder {
    if ('view' in target) {
      return new RedirectResponseBuilder(target.resource, target.view, args)
    }

    return new RedirectResponseBuilder(target.resource, target.name, args)
  }

  /** Creates a response that refreshes the complete page ([[0118]]). */
  refresh(): RefreshResponseBuilder {
    return new RefreshResponseBuilder([])
  }

  /** Creates a response that refreshes the named zones ([[0118]]). */
  refreshZones(zones: string[]): RefreshResponseBuilder {
    return new RefreshResponseBuilder(zones)
  }

  /** Creates an expected error response ([[0100]]). */
  error(status: HttpErrorStatusCode, code: string): ErrorResponseBuilder {
    return new ErrorResponseBuilder(status, code)
  }
}
