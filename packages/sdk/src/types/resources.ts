/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Context } from '@usebacklit/foundation'
import type { DefectReporter } from '@usebacklit/foundation/types'
import type { ActionSuccessResponse, RedirectResponse, RefreshResponse } from '@usebacklit/protocol'

import type { BlockBuilderContract } from './blocks.ts'
import type { ParsedState, StateDefinitions } from './state.ts'
import type { Resource } from '../resources/resource.ts'

/**
 * Path arguments in declaration order, such as `[string]` for `['id']`.
 */
export type ArgValues<Params extends readonly string[]> = {
  -readonly [Index in keyof Params]: string
}

/**
 * Path arguments indexed by parameter name, such as `{ readonly id: string }`
 * for `['id']`. If parameter names are unknown at compile time, a lookup
 * returns `string | undefined`.
 */
export type ParamValues<Params extends readonly string[]> = string extends Params[number]
  ? Record<string, string | undefined>
  : { readonly [Name in Params[number]]: string }

/**
 * Base typed context shared across views, zones and actions. The declared path
 * parameters determine the keys of `ctx.params` and the length of the
 * `ctx.args` tuple. TypeScript rejects undeclared parameter names. When a zone
 * declares `.embedData<Data>()`, `ctx.embedData` is typed as
 * `Data | undefined`.
 *
 * @example
 * ```ts
 * invoices.view('show', ['id']).use(async (ctx) => blocks.callout(ctx.params.id))
 * ```
 */
export type HandlerContext<
  Params extends readonly string[] = readonly string[],
  EmbedData = undefined,
> = Omit<Context, 'args' | 'params' | 'embedData'> & {
  /** Arguments in declaration order. */
  args: ArgValues<Params>

  /** Arguments keyed by parameter name. */
  params: ParamValues<Params>

  /** Preloaded data passed by an embedding parent view or zone. */
  embedData: EmbedData | undefined
}

/**
 * Context passed to a view handler. Exposes `fail`, `notFound`, `redirect` and
 * parsed `state` (narrowed by `.state(...)`, or `Record<string, never>` when
 * omitted), omitting action-only, zone-only and internal embed-tracking
 * members.
 */
export type ViewContext<
  Params extends readonly string[] = readonly string[],
  State extends StateDefinitions = Record<never, never>,
> = Omit<
  HandlerContext<Params>,
  | 'success'
  | 'refresh'
  | 'refreshCurrentZone'
  | 'refreshZone'
  | 'validationError'
  | 'sourceZone'
  | 'embedData'
  | 'embedId'
  | 'embedIds'
  | 'state'
  | 'embedStates'
> & {
  /** Parsed URL state values declared with `.state(...)`, or `Record<string, never>` when omitted. */
  state: ParsedState<State>
}

/**
 * Context passed to a zone handler. Exposes `fail`, `notFound`, `embedId`,
 * typed `embedData` and parsed `state` (narrowed by `.state(...)`, or
 * `Record<string, never>` when omitted), omitting `redirect`, `refresh*`,
 * `sourceZone` and internal embed-tracking members.
 */
export type ZoneContext<
  Params extends readonly string[] = readonly string[],
  EmbedData = undefined,
  State extends StateDefinitions = Record<never, never>,
> = Omit<
  HandlerContext<Params, EmbedData>,
  | 'success'
  | 'redirect'
  | 'refresh'
  | 'refreshCurrentZone'
  | 'refreshZone'
  | 'validationError'
  | 'sourceZone'
  | 'embedIds'
  | 'state'
  | 'embedStates'
> & {
  /** Parsed URL state values declared with `.state(...)`, or `Record<string, never>` when omitted. */
  state: ParsedState<State>
}

/**
 * Context passed to an action handler. Exposes `success` (empty), `redirect`,
 * `refresh*`, `fail`, `notFound`, `validationError`, `sourceZone` and
 * `embedId`, omitting `embedData`, `state`, `embedStates` and internal
 * embed-tracking members.
 */
export type ActionContext<Params extends readonly string[] = readonly string[]> = Omit<
  HandlerContext<Params>,
  'embedData' | 'embedIds' | 'state' | 'embedStates'
>

/**
 * Arguments accepted by a context helper such as `ctx.redirect(show, [id])`.
 * For a definition without parameters, omit the arguments or pass an empty
 * array.
 */
export type DefinitionArgs<Params extends readonly string[]> = Params extends readonly []
  ? [args?: []]
  : [args: ArgValues<Params>]

/**
 * Arguments accepted by `blocks.embed(zone, args, embedData)`. Requires the
 * third argument when `undefined` is not assignable to `EmbedData`, makes it
 * optional when `undefined` is assignable to `EmbedData`, and refuses it when
 * the zone does not declare `.embedData()`.
 */
export type EmbedArgs<Params extends readonly string[], EmbedData = undefined> = [
  NoInfer<EmbedData>,
] extends [undefined]
  ? DefinitionArgs<NoInfer<Params>>
  : undefined extends NoInfer<EmbedData>
    ? NoInfer<Params> extends readonly []
      ? [args?: [], embedData?: NoInfer<EmbedData>]
      : [args: ArgValues<NoInfer<Params>>, embedData?: NoInfer<EmbedData>]
    : [args: ArgValues<NoInfer<Params>>, embedData: NoInfer<EmbedData>]

/**
 * View or zone content as a single block builder or a list of block builders.
 */
export type ContentResult = BlockBuilderContract | BlockBuilderContract[]

/**
 * A view handler can return block builders or a redirect response. Errors are
 * thrown as self-handled exceptions (such as `ctx.notFound()` or `ctx.fail()`).
 */
export type ViewHandlerResult = ContentResult | RedirectResponse

/**
 * A zone handler returns block builders. Errors are thrown as self-handled
 * exceptions (such as `ctx.notFound()` or `ctx.fail()`).
 */
export type ZoneHandlerResult = ContentResult

/**
 * An action handler returns empty success (or nothing), a redirect, or a
 * refresh. Errors are thrown as self-handled exceptions.
 */
export type ActionHandlerResult = ActionSuccessResponse | RedirectResponse | RefreshResponse | void

/**
 * Read data and return view content or a redirect response.
 */
export type ViewHandler<
  Params extends readonly string[],
  State extends StateDefinitions = Record<never, never>,
> = (ctx: ViewContext<Params, State>) => ViewHandlerResult | Promise<ViewHandlerResult>

/**
 * Read data and return zone content.
 */
export type ZoneHandler<
  Params extends readonly string[],
  EmbedData = undefined,
  State extends StateDefinitions = Record<never, never>,
> = (ctx: ZoneContext<Params, EmbedData, State>) => ZoneHandlerResult | Promise<ZoneHandlerResult>

/**
 * Receive the action input after any schema validation. Return an action
 * response or omit the return value to signal empty success.
 */
export type ActionHandler<Params extends readonly string[], Input> = (
  ctx: ActionContext<Params>,
  input: Input
) => ActionHandlerResult | Promise<ActionHandlerResult>

/**
 * The schema’s output type, or `unknown` when the action has no schema.
 */
export type InferActionInput<Schema extends StandardSchemaV1 | undefined> =
  Schema extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<Schema> : unknown

/**
 * URL destination for `ctx.redirect`.
 *
 * @example
 * ```ts
 * return ctx.redirect({ url: 'https://example.com/billing' })
 * ```
 */
export type RedirectUrl = { url: string }

/**
 * A module that exports the result of `defineResource` as its default export.
 *
 * @example
 * ```ts
 * const invoices = defineResource('invoices')
 * export default invoices
 * ```
 */
export type ResourceModule = { default: Resource }

/**
 * Import one resource module on demand.
 */
export type ResourceLoader = () => Promise<ResourceModule>

/**
 * Look up each resource loader by resource name.
 *
 * @example
 * ```ts
 * const resources = {
 *   invoices: () => import('#backlit/invoices'),
 * }
 * ```
 */
export type ResourceLoaders = Record<string, ResourceLoader>

/**
 * A manifest link to a view without parameters. TypeScript checks the resource
 * name against the resource map. The view name accepts any string, so a missing
 * view returns 404 at runtime.
 *
 * @example
 * ```ts
 * const home: ViewEntry<typeof resources> = { resource: 'invoices', view: 'index' }
 * ```
 */
export type ViewEntry<Resources extends ResourceLoaders> = {
  /** The name of the resource, one of the keys of the resources map. */
  resource: NoInfer<keyof Resources & string>
  /** The name of the view in the resource. */
  view: string
}

/**
 * Navigation link to a view without parameters.
 *
 * @example
 * ```ts
 * const entry: NavigationEntry<typeof resources> = {
 *   label: 'Invoices',
 *   to: { resource: 'invoices', view: 'index' },
 * }
 * ```
 */
export type NavigationEntry<Resources extends ResourceLoaders> = {
  /** The text of the entry. */
  label: string
  /** The view that the entry opens. */
  to: ViewEntry<Resources>
}

/**
 * Options for `defineApp`, including the title, resource map, home view and
 * navigation.
 *
 * @example
 * ```ts
 * export default defineApp({
 *   title: 'Acme admin',
 *   resources: { invoices: () => import('#backlit/invoices') },
 *   home: { resource: 'invoices', view: 'index' },
 *   navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
 * })
 * ```
 */
export type AppConfig<Resources extends ResourceLoaders> = {
  /** The title of the app. */
  title: string
  /** The lazy import of the module of each resource, by its name. */
  resources: Resources
  /** The view that the client renders at its root. */
  home: ViewEntry<Resources>
  /** The entries of the navigation, in their order. */
  navigation: NavigationEntry<Resources>[]
  /** Callback that receives recoverable defects reported during requests. */
  onDefect?: DefectReporter
}
