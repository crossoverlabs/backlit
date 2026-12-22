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
import type { BacklitResponse } from '@usebacklit/protocol'

import type { BlockBuilderContract } from './blocks.ts'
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
 * Context passed to view, zone and action handlers. The declared path
 * parameters determine the keys of `ctx.params` and the length of the
 * `ctx.args` tuple. TypeScript rejects undeclared parameter names. When a zone
 * declares `.embedData<Data>()`, `ctx.embedData` is typed as
 * `Data | undefined`.
 *
 * @example
 * ```ts
 * invoices.view('show', ['id']).use(async (ctx) => findInvoice(ctx.params.id))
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
 * A view or zone handler can return content for the SDK to wrap in a success
 * response, or an explicit response such as `ctx.notFound()`.
 */
export type ContentHandlerResult = ContentResult | BacklitResponse

/**
 * Read data and return view or zone content or a Backlit response.
 */
export type ContentHandler<Params extends readonly string[], EmbedData = undefined> = (
  ctx: HandlerContext<Params, EmbedData>
) => ContentHandlerResult | Promise<ContentHandlerResult>

/**
 * Receive the action input after any schema validation. Return a Backlit
 * response or omit the return value to signal success.
 */
export type ActionHandler<Params extends readonly string[], Input> = (
  ctx: HandlerContext<Params>,
  input: Input
) => BacklitResponse | void | Promise<BacklitResponse | void>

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
