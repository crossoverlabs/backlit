/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { AppPreferences, Block, Field, ZoneNode } from '@backlit/contract'
import type { FIELD_NAME, RESOLVE, RESOLVE_FOR, TO_NODE } from './symbols.ts'
import type { ResolveContext } from './resolve_context.ts'
import type { ZoneBuilder } from './builders/zone.ts'

/**
 * A builder whose node is known without fetching. It converts synchronously and
 * is terminal in a walk: a table, a field, any block that holds data rather than
 * nodes ([[0055]]).
 */
export interface Nodeable<T> {
  [TO_NODE](): T
}

/**
 * A builder that holds an authored slot and is therefore walked rather than
 * converted ([[0055]], [[0056]]). The two paths are separate methods so a
 * container never branches on which request it is serving:
 *
 * - `RESOLVE` builds the whole tree, this node included, and is what a
 *   whole-view request runs.
 * - `RESOLVE_FOR` descends looking for one zone and returns it bare — no chrome
 *   around it, because the chrome is already on screen. It returns `undefined`
 *   when the target is not below this node, so a caller can tell "not mine"
 *   from "found".
 */
export interface Resolveable<Node> {
  [RESOLVE](ctx: ResolveContext): Promise<Node>
  [RESOLVE_FOR](ctx: ResolveContext, zoneId: string): Promise<ZoneNode | undefined>
}

/**
 * What may sit in a produced slot: a leaf that converts, or a container that is
 * walked — never a boundary. It is the authoring-side twin of the contract's
 * `ZoneNode.slots.content` being `Block[]` rather than admitting a zone, and it
 * is where [[0056]]'s no-zone-in-a-zone invariant is enforced for an author: a
 * zone's callback returns this, so a zone producing a zone does not compile.
 */
export type Producible<Node extends Block = Block> = Nodeable<Node> | Resolveable<Node>

/**
 * Anything that may sit in an authored slot, which is [[0055]]'s three tiers seen
 * from the authoring side: a leaf, a container, or a host. `resolveContent`
 * tells them apart so a container's author does not have to.
 *
 * The parameter narrows a slot to one family — a widget group takes
 * `Composable<Widget>` — and it reaches the boundary too, which is the whole of
 * [[0060]]: `ZoneBuilder<StatWidget>` satisfies `Composable<Widget>` and
 * `ZoneBuilder<TableNode>` does not. That check happens here, at authoring time,
 * and is deliberately not restated on the wire ([[0061]]).
 */
export type Composable<Node extends Block = Block> = Producible<Node> | ZoneBuilder<Node>

export interface Named<Name extends string> {
  readonly [FIELD_NAME]: Name
}

export type AnyFieldBuilder = Nodeable<Field> & Named<string>

export type FieldNameOf<Fields extends readonly AnyFieldBuilder[]> =
  Fields[number][typeof FIELD_NAME]

export type PickedFields<
  Fields extends readonly AnyFieldBuilder[],
  Keys extends readonly string[],
> = { -readonly [Index in keyof Keys]: Extract<Fields[number], Named<Keys[Index]>> }

/**
 * The request context handed to a view's resolver and to every zone's callback
 * below it. It says which view is being resolved, and grows into the rest of the
 * request-scoped state — filters, sort, pagination, the user — as those land.
 *
 * The identity is here rather than beside the walk because it is part of what a
 * request is: a request is always *for* a view. A zone stamps itself from it, so
 * a zone node is addressable on its own without anything travelling alongside
 * the node ([[0061]]).
 *
 * A `ViewDefinition` composes this from its own resource and id, so neither an
 * author nor a host repeats what the definition already knows.
 */
export type ViewContext = {
  /** The resource the view belongs to. */
  resource: string
  /** The view's id — not a zone's. */
  view: string
}

/**
 * A view's producer. It is evaluated per request: it fetches whatever the view
 * displays and returns its content. The view node is built from what it returns,
 * so data is never baked into the definition. One node or several — a view whose
 * page is two sections returns both.
 */
export type ViewResolver = (
  ctx: ViewContext
) => Composable | Composable[] | Promise<Composable | Composable[]>

/**
 * Which view a walk is resolving. It is not authored — the `ViewDefinition`
 * knows both halves and supplies them — and a zone stamps itself with it, so a
 * zone node on the wire is addressable on its own ([[0061]]).
 */
export type ViewIdentity = {
  resource: string
  view: string
}

/**
 * A zone's resolver, the twin of `ViewResolver` one tier down. It is the
 * callback [[0021]] gives the zone: evaluated on a whole-view request and on a
 * partial naming this zone, skipped entirely on a partial naming another.
 *
 * It returns `Producible`, not `Composable`, which is what refuses a zone
 * producing a zone ([[0056]]) without a rule anything has to check.
 */
export type ZoneResolver<Node extends Block> = (
  ctx: ViewContext
) => Producible<Node> | Producible<Node>[] | Promise<Producible<Node> | Producible<Node>[]>

/**
 * The view's authored header ([[0051]]): a title and a line of description for
 * the page. Both are optional and static per view — the producer's statement
 * about the page, set when the view is registered, not fetched per request.
 */
export type ViewOptions = {
  title?: string
  description?: string
}

/**
 * Reports that a remapper could not coerce a value. Always returns `undefined`,
 * so a remapper can `return onDefect(reason)` in one statement. The caller owns
 * both the reason's context (row, column) and the policy (throw, warn, collect).
 */
export type OnDefect = (reason: string) => undefined

/**
 * A remapper turns whatever an adapter hands back into the representation the
 * protocol specifies for a field kind. It never decides presentation, that is
 * the renderer's job, driven by the hints on the field.
 *
 * A remapper owns the whole value, empty cases included: `null` and `undefined`
 * both reach it, and it decides whether they are empty data or a defect. Only a
 * missing key is withheld, because absence is the caller's concern, not the
 * field's. A value that cannot be coerced is a defect: call `onDefect` with the
 * reason and return its `undefined`, so the caller omits the key and reports
 * where.
 */
export type Remapper = {
  [Kind in Field['kind']]: (
    value: unknown,
    field: Extract<Field, { kind: Kind }>,
    onDefect: OnDefect
  ) => unknown
}

/**
 * A value the producer could not put on the wire, located to a row and column.
 * `rowIndex` is the position within the fetched result set, not a stable record
 * identity, so it is only meaningful alongside the query that produced it.
 */
export interface Defect {
  rowIndex: number
  key: string
  kind: Field['kind']
  value: unknown
  reason: string
}

/**
 * A lazy handle to a resource module. The app holds resources behind these, so
 * a resource is imported only when a request targets one of its views; until
 * then it is never evaluated. The module's default export is the resource.
 */
export type ResourceLoader = () => Promise<{ default: unknown }>

/**
 * One authored navigation entry. `resource` is constrained to the keys of the
 * app's registered resources, so a menu can only point at a resource the app
 * has. The `view` within it is a plain string — a view that does not exist is
 * caught when the entry is followed, not at authoring time.
 */
export type NavigationInput<ResourceKey extends string> = {
  label: string
  resource: ResourceKey
  view: string
  icon?: string
}

/**
 * Every resource name registered across the areas. Mapping each area to its own
 * keys and indexing the result unions them, which is what a request addresses:
 * a name alone, with no area in it.
 */
export type ResourceNames<AreaResources extends Record<string, Record<string, ResourceLoader>>> = {
  [Area in keyof AreaResources]: keyof AreaResources[Area] & string
}[keyof AreaResources]

/**
 * The loader registered under a name, found across the areas. Areas that do not
 * hold the name contribute `never`, which drops out of the union, so what is
 * left is the one loader as registered — the precision `loadResource` returns.
 */
export type ResourceLoaderFor<
  AreaResources extends Record<string, Record<string, ResourceLoader>>,
  Name extends ResourceNames<AreaResources>,
> = {
  [Area in keyof AreaResources]: Name extends keyof AreaResources[Area]
    ? AreaResources[Area][Name]
    : never
}[keyof AreaResources]

/**
 * The shape passed to `defineApp`. An app is a set of areas, and a resource is
 * registered into one of them rather than at the app, so membership is total:
 * every resource has an area, including one that no menu names.
 *
 * The generic is the areas' *resource maps* rather than the areas themselves,
 * which is what keeps inference alive: `resources` in the mapped type below is
 * a direct reference to `AreaResources[Area]`, so the compiler can read the map
 * back out of the argument. Wrapping the area in an alias breaks that, and the
 * failure is silent — the generic widens to its constraint and every check
 * inside it quietly stops firing.
 */
export type AppConfig<AreaResources extends Record<string, Record<string, ResourceLoader>>> = {
  preferences?: AppPreferences
  areas: {
    [Area in keyof AreaResources]: {
      resources: AreaResources[Area]
      navigation: NavigationInput<keyof AreaResources[Area] & string>[]
    }
  }
}

/**
 * Decides what happens when a cell cannot be coerced. Called once per defect.
 * It never changes the wire, which always omits the defective key; it exists to
 * report. A reporter may throw to fail loudly in development.
 */
export type DefectReporter = (defect: Defect) => void
