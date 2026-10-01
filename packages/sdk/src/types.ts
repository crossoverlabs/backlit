/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NextFn } from '@poppinss/middleware/types'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { AsyncOrSync, LazyImport, OneOrMore, Prettify } from '@poppinss/types'
import type {
  Block,
  Condition,
  Field,
  Conditioned,
  FieldRole,
  GetFieldKindsForRole,
  GetFieldRolesForKind,
  Filter,
  SearchParams,
  SearchValues,
  ZoneNode,
  AppPreferences,
  Cardinality,
  ErrorResponse,
  FormActionAddress,
  LinkTargetAddress,
  LookupNode,
  LookupTarget,
  ManifestExtension,
  RedirectResponse,
  RefreshResponse,
  Response as ProtocolResponse,
  SuccessResponse,
  TargetMode,
  TargetDefinition,
  TargetPresentation,
  TargetValue,
  ViewNode,
} from '@backlit/contract'

import type { Resource } from './resource.ts'
import type { HttpRequest } from './http_request.ts'
import type { ViewBuilder } from './builders/view.ts'
import type { ZoneBuilder } from './builders/zone.ts'
import type { LookupBuilder } from './builders/lookup.ts'
import type { FilterBar } from './filter_bar.ts'
import type { ViewDefinition } from './view_definition.ts'
import type { RequestContext } from './request_context.ts'
import type { FieldRemappers } from './field_remappers/main.ts'
import type {
  PARSE,
  APPLY,
  KEYWORD,
  RESOLVE,
  TO_NODE,
  VALUE_FOR,
  STRINGIFY,
  FIELD_NAME,
  FIELD_VALUE,
  FIELD_ROW,
  FILTER_NAME,
  FILTER_VALUE,
  RESOLVE_FOR,
  TO_RESPONSE,
} from './symbols.ts'

/**
 * What a block accepts as one record: any object.
 *
 * The constraint is `object` and not an index signature, because a class
 * instance has no index signature. An ORM gives a row as an instance of its
 * model class, and the SDK reads a value by the field's name, which works for
 * a plain object and for an instance alike. A tighter constraint would refuse
 * every ORM row for a reason the record itself does not have.
 *
 * Each field still checks the record it was configured for, so a field of
 * another resource is still refused ([[0197]]).
 */
export type RecordLike = object

/**
 * A union of names extracted from the resources registered across every area.
 */
export type ExtractResourceNames<Areas extends Record<string, Record<string, ResourceLoader>>> = {
  [Area in keyof Areas]: keyof Areas[Area] & string
}[keyof Areas]

/**
 * Extracts the loader for a resource name across all the areas.
 */
export type ExtractResourceLoader<
  Areas extends Record<string, Record<string, ResourceLoader>>,
  Name extends ExtractResourceNames<Areas>,
> = {
  [Area in keyof Areas]: Name extends keyof Areas[Area] ? Areas[Area][Name] : never
}[keyof Areas]

/**
 * The field names of the resource a relation points at, read back out of the
 * thunk's type — what lets `displayKey` compile only against names the far
 * resource declares.
 */
export type ExtractResourceFieldNames<Target> =
  Target extends Resource<
    string,
    infer Fields extends readonly FieldBuilderContract<string, unknown, never>[]
  >
    ? ExtractFieldNames<Fields>
    : never

/**
 * The record a resource describes, reached through the resource rather
 * than its fields tuple — `ExtractRecordOf` for the places that hold the
 * resource ([[0130]]).
 */
export type ExtractResourceRecord<Target> =
  Target extends Resource<
    string,
    infer Fields extends readonly FieldBuilderContract<string, unknown, never>[]
  >
    ? ExtractRecordOf<Fields>
    : never

/**
 * A union of the names of the given field builders.
 */
export type ExtractFieldNames<
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
> = Fields[number][typeof FIELD_NAME]

/**
 * One named field builder out of a declared list — `PickFieldBuilders` for a
 * single name, without the tuple around it.
 */
export type ExtractFieldByName<
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
  Name extends string,
> = Extract<Fields[number], FieldBuilderContract<Name>>

/**
 * Creates the field-role selections accepted by one declared field list. Each
 * property accepts only roles that support that field's kind.
 *
 * @example
 * ```ts
 * type Roles = GetFieldRoleSelectionsFor<[
 *   TextFieldBuilder<'description'>,
 *   NumberFieldBuilder<'revenue'>,
 * ]>
 * // {
 * //   description?: 'display' | 'input' | 'summary'
 * //   revenue?: 'display' | 'input'
 * // }
 * ```
 */
export type GetFieldRoleSelectionsFor<
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
> = Prettify<{
  [Name in ExtractFieldNames<Fields>]?: GetFieldRolesForKind<
    ExtractFieldByName<Fields, Name> extends Nodeable<infer Node extends Field>
      ? Node['kind']
      : never
  >
}>

/**
 * The value a field builder puts on the wire, read off the `Value` the kind
 * declares. `ExtractFieldValue<ExtractFieldByName<Fields, 'id'>>` is what picking `id`
 * writes.
 */
export type ExtractFieldValue<F> =
  F extends FieldBuilderContract<string, infer Value> ? Value : never

/** Replaces protocol conditions with condition builders in SDK options. */
export type ConditionableOptions<Options = {}> = Omit<Options, keyof Conditioned> & {
  [Key in keyof Conditioned]?: Nodeable<Condition>
}

/**
 * Picks field builders out by name, in the order the names are given. It maps
 * over the names rather than the fields, which is what keeps `pick('sku',
 * 'name')` returning those two builders in that order.
 */
export type PickFieldBuilders<
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
  Keys extends readonly string[],
> = { -readonly [Index in keyof Keys]: Extract<Fields[number], FieldBuilderContract<Keys[Index]>> }

/**
 * The value a field puts on the wire once its cardinality is applied: many
 * wraps it in an array, one passes it through. A field with no declared value
 * — `never` — stays that way: an array of nothing-declared would itself be a
 * declaration the field never made.
 */
export type CardinalityValue<Value, Card extends Cardinality> = [Value] extends [never]
  ? never
  : Card extends 'many'
    ? Value[]
    : Value

/** A union of the names of the given filter builders. */
export type ExtractFilterNames<Filters extends readonly FilterBuilderContract<string>[]> =
  Filters[number][typeof FILTER_NAME]

/**
 * One named filter builder out of a declared list — the filter counterpart of
 * `ExtractFieldByName`.
 */
export type ExtractFilterByName<
  Filters extends readonly FilterBuilderContract<string>[],
  Name extends string,
> = Extract<Filters[number], FilterBuilderContract<Name>>

/** The value a filter's kind parses to, read off the builder. */
export type ExtractFilterValue<F> =
  F extends FilterBuilderContract<string, infer Value> ? Value : never

/**
 * What the filters atom parses to — one key per declared filter, holding the
 * kind's parsed value. Every value can be `undefined` — the URL carried
 * nothing for it, or carried something invalid and it was dropped.
 */
export type ParseFilters<Filters extends readonly FilterBuilderContract<string>[]> = {
  readonly [Name in ExtractFilterNames<Filters>]:
    ExtractFilterValue<ExtractFilterByName<Filters, Name>> | undefined
}

/**
 * The declared params, filled: one string value per name. Every value is an
 * opaque string the resolver or handler interprets; Backlit never parses one.
 */
export type GetParamValuesFor<Names extends ParamNames> = { readonly [K in Names[number]]: string }

/**
 * A field builder the action's input accepts ([[0083]], [[0099]]): named by
 * one of the input's keys and, where the kind declares an output value,
 * declaring the one the input holds at that key. A field that declares no
 * value — spelled `never` — fits any key, since it promises nothing to
 * disagree with.
 */
export type GetFieldBuildersFor<Input, Row = unknown> = {
  [Name in Extract<keyof Input, string>]: FieldBuilderContract<Name, Input[Name], Row>
}[Extract<keyof Input, string>]

/**
 * The initial values a form opens with. The keys are checked against the
 * action's input, so a typo'd key is a compile error; the values are
 * deliberately not — they arrive raw from whatever adapter fetched the record
 * and are remapped to each field's wire shape at emit, the same seam every
 * data-carrying block runs through.
 */
export type FormInitialData<Input> = { [Key in keyof Input]?: unknown }

/**
 * The keys of an action input that a repeater can bind to: those holding an
 * array of objects ([[0147]]). An optional or nullable array still counts —
 * an edit form may open with no rows at all.
 */
export type ExtractRepeaterKeys<Input> = {
  [Key in Extract<keyof Input, string>]: NonNullable<Input[Key]> extends readonly object[]
    ? Key
    : never
}[Extract<keyof Input, string>]

/** The row type of one repeater key: the element of the array at that key. */
export type ExtractRepeaterRow<Input, Key extends keyof Input> =
  NonNullable<Input[Key]> extends readonly (infer Row extends object)[] ? Row : never

/**
 * A filter builder. Every filter is a builder without slots, so it converts
 * to its node directly, and it carries its own name and parsed value at the
 * type level, the way a field builder does.
 *
 * `PARSE` is the one member `FieldBuilderContract` has no counterpart for. A field's
 * raw value comes from an adapter, so remapping is a swappable registry; a
 * filter's raw value comes from the URL, whose encoding the SDK and the
 * client fix between themselves, so each kind parses its own value and
 * nothing is swappable. The value arrives as `unknown` — it is transport
 * data, and the kind's own checks are the only ones that ever ran. Anything
 * invalid parses to `undefined`: a shared link with a stale value must still
 * render the page.
 *
 * `STRINGIFY` is the mirror of `PARSE` ([[0169]]): it turns the parsed value
 * into the URL value the client controls write, one string or an array of
 * strings. A link to a filtered view runs it, so the parsed value is the one
 * input shape for a filter, whoever supplies it.
 */
export interface FilterBuilderContract<
  Name extends string,
  Value = unknown,
> extends Nodeable<Filter> {
  readonly [FILTER_NAME]: Name
  readonly [FILTER_VALUE]?: Value
  [PARSE](raw: unknown): Value | undefined
  [STRINGIFY](value: Value): string | string[]
}

/**
 * What every state atom exposes ([[0123]]). An atom is a stateless
 * definition — filters, a paginator, a sorter — that a view or zone
 * registers. It holds no identity of its own: the binding carries the scope.
 *
 * `PARSE` here takes a whole scope group, unlike a filter kind's `PARSE`,
 * which takes one value. Same symbol, two layers ([[0123]]): the atom's
 * parse calls its kinds' parse. It returns `Value`, never `undefined` — an
 * absent group parses to the atom's empty shape, so the atom decides its
 * default, not the caller.
 */
export interface StateAtomContract<Value = unknown> {
  /**
   * The atom kind's registered root keyword ([[0124]]). The kind freezes
   * it — an instance renames its fields, never its keyword.
   */
  readonly [KEYWORD]: string

  /**
   * Whether changing this atom's values changes the result set ([[0126]]).
   * True for filters and the sorter. A change to such an atom removes the
   * values of every `dependsOnResult` atom in the affected boundary.
   */
  readonly definesResult: boolean

  /**
   * Whether this atom's values are a position inside one result set
   * ([[0126]]). True for the paginator. A presentation atom declares
   * neither flag; no built-in kind declares both.
   */
  readonly dependsOnResult: boolean

  /** The declared field names, checked against zone names at registration. */
  fieldNames(): string[]

  /** Parses one scope's raw values into the atom's typed shape. */
  [PARSE](values: SearchValues): Value

  /**
   * The callback that changes the parsed values into a query ([[0194]]).
   * An atom defined without one has `undefined` here, and its parsed state
   * has no `apply`. The values are `any` and not `Value`, because a
   * function property is contravariant in its parameters, and a concrete
   * atom's callback must stay assignable to the contract.
   */
  readonly [APPLY]: ApplyCallback<any, any, any[]> | undefined
}

/**
 * Changes an atom's parsed values into a query ([[0194]]). The callback
 * receives every value of the atom at once, so it can read a sibling, and an
 * accumulator whose type the author annotates: a `where` object, a query
 * builder, or a condition expression. The SDK never makes, copies, or reads
 * the accumulator. The parameters after it are what `apply` passes through,
 * for a value the defining module cannot hold.
 */
export type ApplyCallback<Value, Acc, Extra extends unknown[] = [], Out = Acc> = (
  values: Value,
  acc: Acc,
  ...extra: Extra
) => Out

/**
 * The atoms a view or zone registers, keyed by code-side handles. A handle
 * names the atom in `view.state` and in the parsed state, and never reaches
 * the URL ([[0124]]).
 */
export type StateAtoms = Record<string, StateAtomContract>

/**
 * One binding of an atom to its scope: the atom the view or zone received,
 * and the zone name the values live under — `undefined` for the view scope.
 * The scope's `state` getter mints it, builders place it, and `ctx.parse`
 * reads it. The atom itself carries no scope, since one definition can
 * register on two scopes at the same time ([[0123]]).
 */
export type StateBinding<Atom extends StateAtomContract> = {
  atom: Atom
  zone: string | undefined
}

/** The registered atoms as bindings — the shape of `view.state`. */
export type ExtractStateBindings<Atoms extends StateAtoms> = {
  readonly [Key in keyof Atoms]: StateBinding<Atoms[Key]>
}

/**
 * What parsing a scope returns — `ctx.parse(view)` — one key per registered
 * atom, holding the atom's parsed values and, when the atom was defined with
 * a callback, `apply` ([[0194]]).
 */
export type ParseState<Atoms extends StateAtoms> = {
  readonly [Key in keyof Atoms]: ParseAtom<Atoms[Key]>
}

/**
 * One atom's parsed state: its values, and `apply` when the atom has a
 * callback. `apply` takes the accumulator and the extra parameters the
 * callback declared, and returns what the callback returns: the accumulator,
 * or a wider object when the callback adds keys to it.
 */
export type ParseAtom<Atom extends StateAtomContract> =
  Atom extends StateAtomContract<infer Value>
    ? Prettify<
        { readonly values: Value } & (Atom extends {
          readonly [APPLY]: ApplyCallback<Value, infer Acc, infer Extra, infer Out>
        }
          ? { apply(acc: Acc, ...extra: Extra): Out }
          : {})
      >
    : never

/**
 * What the paginator atom parses to. `page` comes from the URL and is one
 * or more; anything invalid parses to one. `perPage` is the definition's
 * configuration, echoed here so a query reads one object — and so a
 * URL-carried page size can join later without changing this shape.
 */
export type PaginatorState = {
  page: number
  perPage: number
}

/**
 * What the sorter atom parses to ([[0125]]): the applied sorts in priority
 * order, first entry first. Only declared columns appear, so a consumer
 * matches on a closed union. An empty list means unsorted — the URL carried
 * nothing, or nothing that survived the parse.
 */
export type SorterState<Columns extends readonly string[] = readonly string[]> = {
  column: Columns[number]
  direction: 'asc' | 'desc'
}[]

/**
 * The params a view or action declares, as a tuple of names ([[0094]]). The
 * tuple's order is the address tail's order, and the names are what the
 * resolver or handler reads them back by.
 */
export type ParamNames = readonly string[]

/** The producer kind for one request. */
export type RequestKind = 'view' | 'zone' | 'action' | 'lookup'

/** Values used to create one request context. */
export type RequestContextOptions<
  Kind extends RequestKind,
  Params extends ParamNames = ParamNames,
  Data = Kind extends 'action' ? unknown : never,
  SearchQuery = Kind extends 'lookup' ? string : never,
> = {
  kind: Kind
  resource: string
  name: string
  args?: string[]
  paramValues?: GetParamValuesFor<Params>
  /**
   * The HTTP request, when the request came through HTTP ([[0203]]). Absent
   * for a non-HTTP caller.
   */
  http?: HttpRequest
  /**
   * Whether a definition with a resolver answers the address ([[0204]]).
   * Absent reads as `false`.
   */
  isMounted?: boolean
  /**
   * Whether the address is mounted and its definition is public ([[0204]]).
   * Absent reads as `false`.
   */
  isPublic?: boolean
  /** The zone a zone request names ([[0206]]). Absent for other request kinds. */
  zone?: string
  /**
   * The page's search state, parsed by the host from the request's query
   * string. Absent for a caller with no query — filters then parse to
   * `undefined` values, and the page renders unfiltered.
   */
  search?: SearchParams
} & (Kind extends 'action'
  ? { data: Data }
  : Kind extends 'lookup'
    ? { searchQuery: SearchQuery }
    : object)

/**
 * A view a link may lead to: any view ([[0130]]), with any atoms registered
 * on it. Args are passed explicitly wherever a link is written, so a view
 * without params is linked with no tuple at all.
 */
export type Linkable = ViewDefinition<string, string, ParamNames, any>

/**
 * The filter builders a view registers at the view scope: the declared list
 * of every filters atom on it, as one union. An atom of another kind
 * contributes nothing.
 */
export type ExtractViewFilters<Atoms extends StateAtoms> = Atoms[keyof Atoms] extends infer Atom
  ? Atom extends FilterBar<infer Filters, any>
    ? Filters
    : never
  : never

/**
 * The filters a view target may open with ([[0169]]): the parsed shape of
 * the target view's filters, every key optional — the value `ctx.parse`
 * gives the resolver is the value a link writes. A view with no filters
 * accepts no key.
 */
export type GetFiltersFor<View extends Linkable> =
  View extends ViewDefinition<string, string, ParamNames, infer Atoms>
    ? [ExtractViewFilters<Atoms>] extends [never]
      ? { [name: string]: never }
      : Partial<ParseFilters<ExtractViewFilters<Atoms>>>
    : never

/**
 * The options a link or visit target takes beside its args: the surface it
 * opens in, which is stable ([[0138]]), and the filters the view opens with
 * ([[0169]]), read per record when given as a function.
 */
export type ViewTargetOptions<View extends Linkable, Row> = {
  mode?: TargetMode
  filters?: GetFiltersFor<View> | ((record: Row) => GetFiltersFor<View>)
}

/**
 * What a visit control shows, whether it is present ([[0157]]), and the
 * filters its view opens with ([[0169]]). The filters sit here and not in
 * the address because they are per record, the way the presentation is.
 */
export type VisitPresentation<View extends Linkable> = TargetPresentation & {
  skip?: boolean
  filters?: GetFiltersFor<View>
}

/** A target builder that can resolve its members against one record. */
export interface TargetBuilderContract<Row> {
  [TO_NODE](ctx: RequestContext): TargetDefinition
  [VALUE_FOR](
    record: Row,
    report: ReportDefect,
    options: {
      ctx: RequestContext
      onDefect: DefectReporter
      requireLabel?: boolean
      repeated?: boolean
    }
  ): TargetValue | undefined
}

/**
 * The args tuple a link or action target takes: one value for each param
 * the target declares, in declared order ([[0130]]).
 */
export type GetArgsFor<Params extends ParamNames> = {
  readonly [K in keyof Params]: string | number
}

/**
 * The args tuple a lookup input variant takes: one arg for each param the
 * lookup declares, in declared order ([[0154]]). A field builder is read on
 * the client as the value of the field with that name on the same record as
 * the input. A literal is sent as it is.
 */
export type GetLookupArgsFor<Params extends ParamNames> = {
  readonly [K in keyof Params]:
    FieldBuilderContract<string, unknown, never> | string | number | boolean
}

/**
 * A view's complete address ([[0094]]): the triple, and its key — the string
 * form `resource/view/…args`, derived on demand and never carried on the
 * wire.
 */
export type ViewAddress = {
  resource: string
  view: string
  args: string[]
  key: string
}

/**
 * An action's complete address ([[0094]]) — the same shape a view's has, with
 * the action's name in the middle of the key: `resource/action/…args`.
 */
export type ActionAddress = {
  resource: string
  action: string
  args: string[]
  key: string
}

/**
 * A builder with no slots. There is nothing to fetch or await before the
 * node exists, so the builder hands it back synchronously. Tables and
 * fields work this way — they hold data, not other builders.
 *
 * The context rides in because some leaf nodes carry what only the request
 * knows — a table's state members hold the address and the resolved values
 * ([[0123]]). A builder that needs none of it declares no parameter, which
 * satisfies this signature structurally.
 */
export interface Nodeable<T> {
  [TO_NODE](ctx: RequestContext): T

  /**
   * Builds the per-record half, when the builder has members that travel
   * with the data ([[0129]]). The consumer calls it once per record,
   * handing back the node it built once through `TO_NODE`; undefined
   * means the builder declined the record. The value carries no registry
   * index — the consumer that hoisted the node stamps the index on what
   * comes back. A builder whose node is complete on its own does not
   * define it.
   *
   * The record and options are `never` here so each builder declares its
   * own shapes; a consumer holding the concrete builder calls with them.
   */
  [VALUE_FOR]?(record: never, node: T, report: ReportDefect, options?: never): unknown
}

/**
 * A builder with slots. Its slots have to be filled before its node exists, so
 * it is resolved instead of converted. The two ways of resolving it are separate
 * methods, so the builder never has to check what kind of request it is serving:
 *
 * - `RESOLVE` builds the entire tree, this node included. This is what a request
 *   for the full view runs.
 * - `RESOLVE_FOR` goes looking for a single zone and returns just that zone,
 *   with nothing wrapped around it, since the rest of the page is already on
 *   screen. `undefined` is returned when the zone is not a child of this node.
 */
export interface Resolvable<Node> {
  [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<Node>
  [RESOLVE_FOR](ctx: RequestContext<'view' | 'zone'>, zone: string): Promise<ZoneNode | undefined>
}

/** A builder that creates one protocol response. */
export interface Respondable<ResponseType extends ProtocolResponse = ProtocolResponse> {
  [TO_RESPONSE](): ResponseType
}

/**
 * What a slot asks for: something that produces this kind of node when the slot
 * is resolved. It may be a builder without slots, a builder with slots, or a
 * zone. `toNodes` tells them apart, so whoever owns the slot does not
 * have to.
 *
 * The type parameter narrows a slot to one family of nodes — a widget group
 * takes `Producer<Widget>` — and zones are narrowed by it too:
 * `ZoneBuilder<StatWidget>` fits `Producer<Widget>`, `ZoneBuilder<TableNode>`
 * does not. This is checked while the code is written, and is not checked again
 * once the node crosses the wire.
 *
 * The zone's filters parameter is `any` on purpose. What a zone filters by
 * never changes where the zone fits, and the parameter is invariant — spelled
 * out, a zone with filters would fit no slot at all.
 */
export type Producer<Node extends Block = Block> =
  Nodeable<Node> | Resolvable<Node> | ZoneBuilder<Node, any>

/**
 * One footer row summarising a table's data rows: a label, and the values it
 * puts under the fields they belong to.
 *
 * `FieldNames` is the names the table actually declares, so only those compile.
 * A value may be left undefined, which shows as empty — that is missing data
 * rather than a mistake, and it is the reason naming a field that does not
 * exist is treated as the typo it is instead.
 */
export type TableFooterRow<FieldNames extends string> = {
  label: string
  values: Partial<Record<FieldNames, unknown>>
}

/**
 * A field builder. Every field is a builder without slots, so it converts to its
 * node directly, and it carries its own name at the type level. The name is on a
 * symbol so it cannot clash with anything on the field node.
 *
 * `Value` is the value the field puts on the wire once the remapper has run —
 * declared by each kind where the kind is written, never assigned, and read by
 * everything downstream: a lookup's pick claims it, a form's binding checks it,
 * a renderer's primitive types against it. A kind that leaves it off says
 * `unknown`, which claims nothing and is checked nowhere.
 *
 * `FieldBuilderContract<string>` is any field builder, whatever it is called.
 */
export interface FieldBuilderContract<
  Name extends string,
  Value = unknown,
  // Row is contravariant, so the two ends of it read differently: a
  // field whose Row is `unknown` reads any row, and a bound whose Row is
  // `never` accepts any field. Values default to the first; bounds that
  // must take every field write the second out.
  in Row = unknown,
> extends Nodeable<Field> {
  readonly [FIELD_NAME]: Name
  readonly [FIELD_VALUE]?: Value

  /**
   * The row this field reads — the record `VALUE_FOR` is called with at
   * emit, carried at the type level. Function-position so the check runs
   * the right way around: a field reading a subset of the row passes, a
   * field built for different rows is refused where field meets data.
   * Never assigned.
   */
  readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * Builds the value for one record ([[0131]]). Required on every field
   * builder — a consumer holding a field calls it without checking — while
   * the wider `Nodeable` keeps it optional for builders whose node is
   * complete on its own. The shapes are `never` for the reason they are
   * on `Nodeable`: each builder declares its own.
   */
  [VALUE_FOR](record: never, node: Field, report: ReportDefect, options?: never): unknown
}

/**
 * The record a resource's declared fields describe: each field's name
 * mapped to the value its kind resolves to. It is what a relation's
 * display callbacks read ([[0130]]) — the related resource is the source
 * of truth for a ref, so a value the schema does not declare is linked
 * where the data is, not here.
 */
export type ExtractRecordOf<
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
> = {
  [F in Fields[number] as F[typeof FIELD_NAME]]: NonNullable<F[typeof FIELD_VALUE]>
}

/**
 * Runs an action with validated data and request state in one context. It
 * returns nothing for a plain success, or a response through the context
 * helpers. It never returns a raw response object.
 */
export type ActionHandler<
  Schema extends StandardSchemaV1,
  Params extends ParamNames = readonly [],
> = (
  ctx: RequestContext<'action', Params, StandardSchemaV1.InferOutput<Schema>>
) => AsyncOrSync<void | Respondable<ValidActionResponse>>

/** Protocol responses that an action can return. An action success carries no node. */
export type ValidActionResponse =
  (SuccessResponse & { node?: undefined }) | RedirectResponse | RefreshResponse | ErrorResponse

/** Protocol responses that a view can return. */
export type ValidViewResponse =
  (SuccessResponse & { node: ViewNode }) | RedirectResponse | ErrorResponse

/**
 * Protocol responses that a zone can return. A zone partial runs the view
 * resolver, so it can contain the view's redirect.
 */
export type ValidZoneResponse =
  (SuccessResponse & { node: ZoneNode }) | RedirectResponse | ErrorResponse

/**
 * Protocol responses that a lookup can return. A middleware redirect can
 * reach every producer ([[0109]]) — a session can end while a picker is open
 * — so the redirect is part of the set.
 */
export type ValidLookupResponse =
  (SuccessResponse & { node: LookupNode }) | RedirectResponse | ErrorResponse

/**
 * Builds a view's content. It runs on every request: it fetches whatever the
 * view displays and returns the producers for it, so data is never baked into
 * the definition. Return one or several — a page made of two sections returns
 * both.
 *
 * The view builder is handed over as well, so the title and description are set
 * here alongside everything else the view needs a query to know. The context
 * carries the args the view was addressed with, typed from the declaration.
 *
 * Instead of content, the resolver can return a redirect or error response
 * through the context helpers ([[0100]]). The SDK wraps content in the success
 * response, so the resolver never builds one itself.
 */
export type ViewResolver<Params extends ParamNames = readonly [], Atoms extends StateAtoms = {}> = (
  ctx: RequestContext<'view' | 'zone', Params>,
  view: ViewBuilder<Atoms>
) => AsyncOrSync<OneOrMore<Producer> | Respondable<RedirectResponse | ErrorResponse>>

/**
 * Builds a zone's content — the same job as `ViewResolver`, one level down. It
 * runs when the full view is requested, and on a partial for this zone. It is
 * skipped entirely on a partial for a different zone.
 *
 * The context's paramValues are untyped here — a zone declared inline closes over
 * its view resolver's typed context when it needs them, and threading the
 * declaration's tuple through every builder would infect each one's signature
 * for little in return.
 *
 * The zone builder is handed over as well: its `state` bindings are what a
 * panel or section inside the zone places, and `ctx.parse(zone)` is how the
 * resolver reads the zone's own state values ([[0123]]).
 *
 * Zones cannot be nested, hence a zone resolver cannot resolve a nested zone.
 */
export type ZoneResolver<Node extends Block, Atoms extends StateAtoms = {}> = (
  ctx: RequestContext<'view' | 'zone'>,
  zone: ZoneBuilder<Node, Atoms>
) => AsyncOrSync<OneOrMore<Nodeable<Node> | Resolvable<Node>>>

/**
 * Builds a lookup response for each request. Instead of the filled builder,
 * the resolver can return an error response through the context helpers
 * ([[0100]]).
 */
export type LookupResolver<
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
  Params extends ParamNames = readonly [],
> = (
  ctx: RequestContext<'lookup', Params>,
  lookup: LookupBuilder
) => AsyncOrSync<LookupBuilder<Fields> | Respondable<ErrorResponse>>

/**
 * Reports that a remapper could not remap a value. It always returns
 * `undefined`, so a remapper can report and give up in one line:
 * `return report(reason)`.
 *
 * The remapper only supplies the reason. Which row and field it came from, and
 * what to do about it — throw, warn, or collect — are the reporter's.
 *
 * @example
 * ```ts
 * const report: ReportDefect = (reason) => {
 *   console.warn(reason)
 *   return undefined
 * }
 * ```
 */
export type ReportDefect = (reason: string) => undefined

/**
 * Turns whatever the adapter hands back into the shape the protocol expects for
 * a field kind. It never decides how a value looks — that is the renderer's job,
 * driven by the selected role and the field variant.
 *
 * A remapper is given the selected value, its field, the complete source
 * record, its parent `FieldRemappers`, and the defect reporter. It can use the
 * parent to remap nested fields. It also decides whether a missing key, `null`,
 * or `undefined` means "no data" or "something is wrong" for its field kind.
 *
 * When a value cannot be remapped, call `report` with the reason and return
 * what it gives back. The caller then leaves the key out and records where it
 * went wrong.
 *
 * The role is a type-level association. It is not passed to the remapper at
 * runtime because the role registry has already selected the function.
 *
 * @example
 * ```ts
 * const remapNumber: FieldRemapper<'display', 'number'> = (
 *   value,
 *   _field,
 *   _record,
 *   _parent,
 *   report
 * ) => {
 *   return typeof value === 'number' ? value : report('expected a number')
 * }
 * ```
 */
export type FieldRemapper<Role extends FieldRole, Kind extends GetFieldKindsForRole<Role>> = (
  value: unknown,
  field: Extract<Field, { kind: Kind }>,
  record: Record<string, unknown>,
  parent: FieldRemappers,
  report: ReportDefect
) => unknown

/**
 * Creates the complete field-kind remapper map for one role. Every field kind
 * supported by the role is required, including a kind whose variant is `never`
 * — except the relations. A remapper reformats a value; a relation reshapes
 * and never reformats, so `ref` and `has` have no remappers and never reach
 * `remapField` ([[0131]]).
 *
 * @example
 * ```ts
 * type DisplayRemappers = FieldRemapperMap<'display'>
 * // {
 * //   text: FieldRemapper<'display', 'text'>
 * //   number: FieldRemapper<'display', 'number'>
 * //   boolean: FieldRemapper<'display', 'boolean'>
 * //   date: FieldRemapper<'display', 'date'>
 * //   enum: FieldRemapper<'display', 'enum'>
 * //   group: FieldRemapper<'display', 'group'>
 * // }
 * ```
 */
export type FieldRemapperMap<Role extends FieldRole> = Prettify<{
  [Kind in Exclude<GetFieldKindsForRole<Role>, 'ref' | 'has'>]: FieldRemapper<Role, Kind>
}>

/**
 * Creates the union of complete built-in roles that can recover a missing
 * main-role remapper.
 *
 * @example
 * ```ts
 * type FallbackRole = FieldRemapperFallbackRole
 * // 'display' | 'input'
 * ```
 */
export type FieldRemapperFallbackRole = 'display' | 'input'

/**
 * A value that could not be sent, with where it came from.
 *
 * `index` is the position in the fetched rows when the block carries many; it
 * is left off for a block that carries one record. It is a position, not a
 * record id, so it only means something next to the query that produced the
 * rows.
 */
export interface Defect {
  index?: number
  /** The field the value belongs to. Absent for a defect with no field — a target's. */
  field?: string
  kind?: Field['kind']
  value?: unknown
  reason: string
}

/**
 * The server half of an extension: a function the app runs once, which does
 * whatever the extension needs doing and says what it is.
 *
 * It is a function rather than a description of what to install because the
 * things it extends are classes, and a class only widens by merging an interface
 * into it. That merge has to be written by hand, so the extension writes it, and
 * then adds the method itself:
 *
 * ```ts
 * declare module '@backlit/sdk' {
 *   interface FieldsFactory {
 *     calendarDate<Name extends string>(name: Name): CalendarDateFieldBuilder<Name>
 *   }
 * }
 *
 * export default function calendar(): ManifestExtension {
 *   FieldsFactory.macro('calendarDate', (name) => new CalendarDateFieldBuilder(name))
 *   remappers.registerRemappers('display', { calendarDate: remapCalendarDate })
 *   return { name: 'calendar', version: '1.0.0' }
 * }
 * ```
 *
 * Doing it this way is what keeps the two halves honest. `macro` only takes a
 * name the factory's interface declares, and only a value matching the signature
 * declared for it, so an extension that forgets its augmentation or implements
 * it differently does not compile. A list of things to install could only
 * restate those names as strings and hope they matched.
 *
 * What it returns is how the extension identifies itself to the client, and the
 * parts it contributes to the app ([[0207]]).
 */
export type BacklitExtension = () => ExtensionDefinition

/**
 * One area at its erased shape: the form an app area and an extension area
 * share ([[0207]]).
 */
export type AreaDefinition = {
  label: string
  icon?: string
  resources: Record<string, ResourceLoader>
  navigation: NavigationItem<string>[]
}

/**
 * What an extension returns ([[0207]]): its identity for the manifest, and the
 * middleware and areas it contributes. The extension middleware runs before
 * the app middleware, and the extension areas follow the app areas.
 */
export type ExtensionDefinition = ManifestExtension & {
  middleware?: MiddlewareLoader[]
  areas?: Record<string, AreaDefinition>
}

/**
 * A lazy handle to a resource module, whose default export is the resource. The
 * app holds resources behind these, so a resource module is only imported once a
 * request asks for one of its views.
 */
export type ResourceLoader = LazyImport<unknown>

/** A loaded resource, read without the app's typed generics. The kernel reads it. */
export type LoadedResource = Resource<string, readonly FieldBuilderContract<string>[]>

/**
 * The signed-in user on `ctx.user` ([[0205]]). It is empty here. The app
 * declares its user fields with declaration merging, and every auth extension
 * uses this one type:
 *
 * ```ts
 * declare module '@backlit/sdk/types' {
 *   interface AuthUser {
 *     id: string
 *     email: string
 *   }
 * }
 * ```
 */
export interface AuthUser {}

/** The attributes of a cookie that the cookie jar writes ([[0203]]). */
export type CookieOptions = {
  maxAge?: number
  expires?: Date
  path?: string
  domain?: string
  httpOnly?: boolean
  secure?: boolean
  sameSite?: 'strict' | 'lax' | 'none'
}

/**
 * The cookies of one HTTP request ([[0203]]). The host adapter supplies the
 * jar, and each method calls the host framework directly. The host decides if
 * a cookie is signed, encrypted, or plain.
 *
 * `get` reads the request only. A `set` or a `delete` in the same request does
 * not change what `get` returns.
 */
export type CookieJar = {
  get(name: string): Promise<string | undefined>
  set(name: string, value: string, options?: CookieOptions): Promise<void>
  delete(name: string, options?: CookieOptions): void
}

/** The lazy accessors and the cookie jar a host adapter supplies to `HttpRequest` ([[0101]]). */
export type HttpRequestOptions = {
  query(): Record<string, string | string[]>
  headers(): Record<string, string>
  json(): Promise<unknown>
  formdata(): Promise<FormData>
  cookies: CookieJar
}

/**
 * The transport values an app method receives. An HTTP caller passes `http`.
 * A non-HTTP caller passes none ([[0101]], [[0203]]).
 */
export type Transport = { http: HttpRequest }

/**
 * One middleware ([[0103]], [[0109]]). It runs after the kernel resolved the
 * address, and reads `ctx.isMounted` and `ctx.isPublic` ([[0204]]). It reads
 * the HTTP request from `ctx.http` ([[0203]]).
 *
 * It can add typed context values, pass control on with `next`, or answer the
 * request itself. It can return every response a resolver for the request
 * kind can return, so it reads `ctx.kind` to return a correct one. A view or
 * a lookup builder from `ctx.view()` or `ctx.lookup()` is also a response
 * ([[0206]]). When it calls `next`, the resolver's response is the response.
 */
export type Middleware = (
  ctx: RequestContext,
  next: NextFn
) => AsyncOrSync<
  | void
  | ViewBuilder
  | LookupBuilder
  | Respondable<ValidViewResponse | ValidZoneResponse | ValidActionResponse | ValidLookupResponse>
>

/** A lazy import of one middleware, resolved on the first request ([[0109]]). */
export type MiddlewareLoader = LazyImport<Middleware>

/**
 * One entry in an area's navigation. `resource` is limited to the resources the
 * app has registered, so navigation cannot point at one that does not exist.
 *
 * `view` is only a string, so an entry naming a view that was never registered
 * is caught when someone follows it rather than when it is written. An entry
 * may only name a view without params ([[0094]]) — there are no values to fill
 * an address with from a menu.
 */
export type NavigationEntry<ResourceKey extends string> = {
  label: string
  resource: ResourceKey
  view: string
  icon?: string
}

/**
 * A group of navigation entries with a label above them. A group has no icon
 * and cannot contain a group.
 */
export type NavigationGroup<ResourceKey extends string> = {
  label: string
  items: NavigationEntry<ResourceKey>[]
}

/** One item in an area's navigation: an entry, or a group of entries. */
export type NavigationItem<ResourceKey extends string> =
  NavigationEntry<ResourceKey> | NavigationGroup<ResourceKey>

/**
 * The shape passed to `defineApp`. Resources are registered inside an area and
 * not on the app itself, so every resource has an area — including one no
 * navigation points at.
 *
 * The generic is the areas' resource maps rather than the areas themselves,
 * because `resources` below has to point straight at `Areas[Area]` for the
 * compiler to read the map back out of the argument. Wrapping the area in
 * an alias breaks inference silently: the generic widens to its constraint and
 * every check inside it stops firing.
 */
export type AppConfig<Areas extends { [area: string]: { [resource: string]: ResourceLoader } }> = {
  preferences?: AppPreferences
  /**
   * The extensions this app installs, run in the order given. They run as the
   * app is built, which is before any resource module does, since a resource is
   * only imported once a request asks for one of its views. That is what lets a
   * resource use a builder an extension added.
   */
  extensions?: BacklitExtension[]
  /**
   * The middleware this app runs before every resolver, in the order given
   * ([[0103]]). Each entry is a lazy import, the same as a resource, so no
   * middleware module runs at registration ([[0109]]).
   */
  middleware?: MiddlewareLoader[]
  areas: {
    [Area in keyof Areas]: {
      /** The text a person reads for the area ([[0185]]). */
      label: string
      /** An icon name for the area. The brand menu draws it ([[0185]]). */
      icon?: string
      resources: Areas[Area]
      navigation: NavigationItem<keyof Areas[Area] & string>[]
    }
  }
}

/**
 * Decides what happens when a value cannot be sent. Called once per defect.
 *
 * It cannot change what gets sent — the bad key is left out either way. It is
 * only there to report, and it may throw to fail loudly during development.
 */
export type DefectReporter = (defect: Defect) => void

/**
 * What an author says about a view, lookup, or action an agent may use. A
 * definition without them is not a tool: an agent cannot use what has no
 * description, so the description is the opt-in.
 */
export type AgentOptions = {
  /** One sentence a model reads to decide when to use it. */
  description: string
  /**
   * On a lookup: this is the search an agent runs to find records of the
   * resource. One lookup for each resource carries it.
   */
  search?: boolean
}

/**
 * The definition an agent tool was built from, as the protocol addresses it:
 * a link for a view, a lookup target for a lookup, a form address for an
 * action. None carries args, because the model binds those on each call. It
 * is protocol data, so it can travel to a client or an audit log as it is.
 */
export type AgentToolSource = LinkTargetAddress | LookupTarget | FormActionAddress

/**
 * What a tool answers. A view tool answers with its address, which the chat
 * shows as a link. A lookup tool answers with rows. An action tool answers
 * with the action's response: a success with its notifications, a redirect
 * or refresh, or an error with its field errors, the same response a form
 * gets. The shape is one of a closed set, so a runtime adapter maps each
 * kind and nothing else.
 */
export type AgentToolResult =
  | { kind: 'data'; value: unknown }
  | { kind: 'address'; address: ViewAddress; title?: string }
  | { kind: 'response'; response: ValidActionResponse }

/**
 * One tool an agent can call, built from a definition that carries agent
 * options. It is plain data: what the tool is called, what it is for, where
 * it came from, and what a call must contain. It does not run itself. The
 * host runs it through the app's public methods, reading `source` to pick
 * the method, and a runtime adapter wraps that in whatever the runtime
 * calls an execute.
 *
 * The input is what the model sees and fills, as JSON Schema: one required
 * string for each declared param, named as the author named it, plus
 * `query` for a lookup. The host reads the params back out of the input in
 * declared order and binds them as the address args; the model never sees
 * the word args.
 */
export type AgentTool = {
  /** `resource_definition`, for example `customers_detail`. */
  name: string
  /** The author's sentence, from the agent options. */
  description: string
  source: AgentToolSource
  /** JSON Schema for the object a call sends. */
  input: Record<string, unknown>
  /** Whether a call changes data. An action does. A view or lookup does not. */
  mutates: boolean
}
