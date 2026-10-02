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
  KeywordGroup,
  TargetMode,
  ValidationError,
  HttpErrorStatusCode,
} from '@backlit/contract'

import {
  E_ACTION_FAILED,
  E_DUPLICATE_ZONE,
  E_MISSING_PARAMS,
  E_KEYWORD_CONFLICT,
  E_UNAUTHENTICATED,
  E_WRONG_REQUEST_KIND,
  E_ZONE_STATE_COLLISION,
  E_DUPLICATE_STATE_FIELD,
} from './errors.ts'

import { APPLY, KEYWORD, PARSE } from './symbols.ts'
import { view, type ViewBuilder } from './builders/view.ts'
import { LookupBuilder } from './builders/lookup.ts'
import { ZoneDefinition } from './zone_definition.ts'
import type {
  AuthUser,
  ParamNames,
  ParseState,
  RequestKind,
  StateAtoms,
  StateBinding,
  GetParamValuesFor,
  StateAtomContract,
  ExtractStateBindings,
  RequestContextOptions,
} from './types.ts'
import type { HttpRequest } from './http_request.ts'
import type { ViewDefinition } from './view_definition.ts'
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

  /**
   * The HTTP request, when the request came through HTTP ([[0203]]). A
   * middleware or a resolver checks `if (ctx.http)` to find the transport.
   * It is `undefined` for a non-HTTP request.
   */
  readonly http: HttpRequest | undefined

  /**
   * Whether a definition with a resolver answers the address ([[0204]]). The
   * kernel resolves the address before middleware runs. A middleware can
   * answer a request whose address is not mounted.
   */
  readonly isMounted: boolean

  /**
   * Whether the address is mounted and its definition is public ([[0204]]).
   * An address that is not mounted is not public, so a middleware gives the
   * same response to a missing address and to a private one.
   */
  readonly isPublic: boolean

  /**
   * The signed-in user ([[0205]]). An auth middleware sets it. The kernel
   * rejects a private address when it is not set.
   */
  user?: AuthUser

  /**
   * The surface this request renders into, from the `X-Backlit-Mode` header:
   * `page` unless the client said `modal` or `drawer`. A resolver or handler
   * reads it to answer for the surface — a create action in a dialog answers
   * a plain success where its page form would redirect.
   */
  readonly mode: TargetMode

  readonly args: string[]
  readonly paramValues: GetParamValuesFor<Params>
  declare readonly searchQuery: SearchQuery

  /** The page's search state; an absent one reads as empty. */
  #search: SearchParams

  #data?: Data

  /**
   * The zone IDs registered on the page ([[0208]]). A context made for an
   * embedded zone shares the set with the context that embeds it, so a
   * duplicate at any depth is found.
   */
  #zones = new Set<string>()

  /** The view-scope field names, per keyword, reserved against zone IDs ([[0124]]). */
  #viewFields = new Map<string, Set<string>>()

  /** The result flags seen per keyword — one keyword, one pair ([[0124]], [[0126]]). */
  #keywordFlags = new Map<string, { definesResult: boolean; dependsOnResult: boolean }>()

  constructor(request: RequestContextOptions<Kind, Params, Data, SearchQuery>) {
    this.kind = request.kind
    this.resource = request.resource
    this.name = request.name
    this.http = request.http
    this.isMounted = request.isMounted ?? false
    this.isPublic = request.isPublic ?? false
    this.mode = this.#modeOf(request.http)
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
   * Reads the surface a request renders into from its `X-Backlit-Mode`
   * header. An absent or unknown value reads as `page`, so an adapter that
   * never sends the header serves pages, unchanged. A non-HTTP request has no
   * header and reads as `page`.
   */
  #modeOf(http: HttpRequest | undefined): TargetMode {
    const value = http?.headers()['x-backlit-mode']
    return value === 'modal' || value === 'drawer' ? value : 'page'
  }

  /**
   * Reads one binding's values out of its keyword's group in the search state
   * ([[0124]]): the group's own scalar values when the binding names no zone,
   * one zone's sub-object when it does. An absent group reads as an empty
   * one, and the atom then parses its empty shape.
   */
  #valuesOf(binding: StateBinding<StateAtoms[string]>): SearchValues {
    const group = this.#search[binding.atom[KEYWORD]]

    if (typeof group !== 'object' || Array.isArray(group)) {
      return {}
    }

    return this.#sliceGroup(group, binding.zone)
  }

  /**
   * Slices one keyword's group by scope: the scalar values for the view
   * scope, one zone's sub-object for a zone. A zone's slot holding a scalar,
   * or a view field holding an object, is not this scope's data and drops.
   */
  #sliceGroup(group: KeywordGroup, zone: string | undefined): SearchValues {
    if (zone === undefined) {
      const values: SearchValues = {}

      for (const [key, value] of Object.entries(group)) {
        if (typeof value === 'string' || Array.isArray(value)) {
          values[key] = value
        }
      }

      return values
    }

    const scoped = group[zone]
    return typeof scoped === 'object' && !Array.isArray(scoped) ? scoped : {}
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
   * Fills the declared param values from the args ([[0109]]). The kernel
   * calls this for a mounted address before middleware runs ([[0204]]), and
   * a definition calls it again when its resolver runs, so a definition that
   * runs without the kernel also has the values. Throws when the args do not
   * cover every name.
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
   * Makes the context for a zone that this request embeds ([[0208]]). The
   * zone gets its own address and params, so its resolver reads its own
   * `paramValues`. Everything else is this request's: the HTTP request, the
   * search state, the user, and the values a middleware added. The zone IDs
   * and the reserved state fields are shared, so a duplicate on the page is
   * found at any depth.
   *
   * No middleware runs for the zone, and its public flag is not checked: an
   * embedded zone runs inside the request that embeds it.
   */
  forZone<ZoneParams extends ParamNames>(
    zone: { resource: string; name: string; isPublic: boolean },
    args: string[]
  ): RequestContext<'zone', ZoneParams> {
    const context = new RequestContext<'zone', ZoneParams>({
      kind: 'zone',
      resource: zone.resource,
      name: zone.name,
      args,
      isMounted: true,
      isPublic: zone.isPublic,
      ...(this.http && { http: this.http }),
      search: this.#search,
    })

    if (this.user !== undefined) {
      context.user = this.user
    }

    context.#zones = this.#zones
    context.#viewFields = this.#viewFields
    context.#keywordFlags = this.#keywordFlags

    // A middleware adds its values through declaration merging, such as
    // `ctx.emailPasswordAuth`. They are own properties that the new context
    // does not have, so they are copied over.
    for (const key of Object.keys(this)) {
      if (!Object.hasOwn(context, key)) {
        Reflect.set(context, key, Reflect.get(this, key))
      }
    }

    return context
  }

  /**
   * Parses one scope's registered state out of the search state ([[0123]]):
   * one key per registered atom, each atom parsing its own values. Each
   * binding names its keyword's group and its scope inside it, and the
   * request carries every scope at all times, so any scope parses at any
   * point:
   *
   * ```ts
   * const { filters, paginator } = ctx.parse(view)
   * const { filters: zoneFilters } = ctx.parse(activityZone)
   * ```
   *
   * Each key holds the atom's `values`. An atom defined with a callback
   * also gets `apply` ([[0194]]), which runs the callback once with these
   * values, the accumulator, and the extra arguments:
   *
   * ```ts
   * const where = filters.apply({})
   * ```
   */
  parse<Atoms extends StateAtoms>(scope: {
    state: ExtractStateBindings<Atoms>
  }): ParseState<Atoms> {
    const parsed: Record<string, unknown> = {}

    for (const [key, binding] of Object.entries<StateBinding<StateAtoms[string]>>(scope.state)) {
      const values = binding.atom[PARSE](this.#valuesOf(binding))
      const apply = binding.atom[APPLY]

      parsed[key] =
        apply === undefined
          ? { values }
          : { values, apply: (acc: unknown, ...extra: unknown[]) => apply(values, acc, ...extra) }
    }

    return parsed as ParseState<Atoms>
  }

  /**
   * Records one atom's keyword and its result flags. One keyword carries
   * one pair of flags ([[0124]], [[0126]]): the client resets state by
   * keyword, so two kinds under one keyword with different flags cannot
   * both be right. The first atom seen sets the pair; a later disagreement
   * is refused.
   */
  #recordKeyword(atom: StateAtomContract): void {
    const keyword = atom[KEYWORD]
    const flags = this.#keywordFlags.get(keyword)

    if (flags === undefined) {
      this.#keywordFlags.set(keyword, {
        definesResult: atom.definesResult,
        dependsOnResult: atom.dependsOnResult,
      })
      return
    }

    if (
      flags.definesResult !== atom.definesResult ||
      flags.dependsOnResult !== atom.dependsOnResult
    ) {
      throw new E_KEYWORD_CONFLICT([keyword])
    }
  }

  /**
   * Records the view-scope field names, per keyword ([[0124]]). The view
   * definition calls this before composition, from the atoms the view
   * registered. Two atoms of one kind in one scope collide on a shared
   * field name and the second definition renames through its options.
   * Inside one keyword's group, view fields and zone IDs share a level, so
   * `register` refuses a zone whose ID is one of these names. A view request
   * resolves every zone, so the check runs on every view request.
   */
  reserveStateFields(bindings: ExtractStateBindings<StateAtoms>): void {
    for (const binding of Object.values(bindings)) {
      const keyword = binding.atom[KEYWORD]
      const fields = this.#viewFields.get(keyword) ?? new Set()

      this.#recordKeyword(binding.atom)

      for (const field of binding.atom.fieldNames()) {
        if (fields.has(field)) {
          throw new E_DUPLICATE_STATE_FIELD([field, keyword])
        }

        fields.add(field)
      }

      this.#viewFields.set(keyword, fields)
    }
  }

  /**
   * Records a zone ID and rejects a duplicate ([[0208]]). The atoms are the
   * zone's own: the zone's ID appears under their keywords' groups and no
   * others, so only there can it collide with a view-scope field
   * ([[0124]]). The zone's atoms get the same two checks the view's get:
   * one field name per kind inside the zone, and one pair of result flags
   * per keyword.
   */
  register(zone: string, atoms: Iterable<StateAtomContract> = []): void {
    const fieldsByKeyword = new Map<string, Set<string>>()

    for (const atom of atoms) {
      const keyword = atom[KEYWORD]
      const fields = fieldsByKeyword.get(keyword) ?? new Set()

      this.#recordKeyword(atom)

      if (this.#viewFields.get(keyword)?.has(zone)) {
        throw new E_ZONE_STATE_COLLISION([zone, keyword])
      }

      for (const field of atom.fieldNames()) {
        if (fields.has(field)) {
          throw new E_DUPLICATE_STATE_FIELD([field, keyword])
        }

        fields.add(field)
      }

      fieldsByKeyword.set(keyword, fields)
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

  /**
   * Creates a response that refreshes one zone by its ID ([[0208]]). For the
   * default ID, pass the zone and its args. For an explicit ID, pass the ID.
   * The client refreshes each zone whose ID is equal to it.
   *
   * ```ts
   * return ctx.refreshZone(todoList, [todo.projectId])
   * return ctx.refreshZone('done_todos')
   * ```
   */
  refreshZone(id: string): RefreshResponseBuilder
  refreshZone<Zone extends ZoneDefinition<string, string, ParamNames, any, any, any>>(
    zone: Zone,
    ...args: Zone['params'] extends infer ZoneParams extends ParamNames
      ? ZoneParams extends readonly []
        ? []
        : [values: { readonly [Index in keyof ZoneParams]: string | number }]
      : never
  ): RefreshResponseBuilder
  refreshZone(
    zone: string | ZoneDefinition<string, string, ParamNames, any, any, any>,
    args?: readonly (string | number)[]
  ): RefreshResponseBuilder {
    const id = typeof zone === 'string' ? ZoneDefinition.checkId(zone) : zone.getDefaultId(args)
    return new RefreshResponseBuilder([id])
  }

  /** Creates an expected error response ([[0100]]). */
  error(status: HttpErrorStatusCode, code: string): ErrorResponseBuilder {
    return new ErrorResponseBuilder(status, code)
  }

  /**
   * Throws `E_UNAUTHENTICATED` when the address is private and no user is
   * signed in ([[0205]]). The kernel converts the error to the rejection: a
   * redirect to the login page, or the `401` error response. The kernel runs
   * this check before every resolver. A middleware that answers a private
   * address itself must call it too.
   */
  ensureIsLoggedIn(): void {
    if (!this.isPublic && this.user === undefined) {
      throw new E_UNAUTHENTICATED()
    }
  }

  /**
   * Creates a view builder for this request ([[0206]]). A middleware fills it
   * and returns it, and the kernel makes the success response. It works for
   * a view request only: a middleware cannot answer a zone request with a
   * zone ([[0208]]).
   *
   * ```ts
   * return ctx.view().setTitle('Log in').setContent([form])
   * ```
   */
  view(): ViewBuilder {
    if (this.kind !== 'view') {
      throw new E_WRONG_REQUEST_KIND(['view', this.kind])
    }

    return view(this.name)
  }

  /**
   * Creates a lookup builder for this request ([[0206]]). A middleware fills
   * it and returns it, and the kernel makes the success response.
   *
   * ```ts
   * return ctx.lookup().setFields(countries.pick('code', 'name')).withData(rows)
   * ```
   */
  lookup(): LookupBuilder {
    if (this.kind !== 'lookup') {
      throw new E_WRONG_REQUEST_KIND(['lookup', this.kind])
    }

    return new LookupBuilder()
  }
}
