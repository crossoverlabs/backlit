/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type {
  GetArgValuesFor,
  GetParamValuesFor,
  HandlerContext,
} from '@usebacklit/foundation/types'
import type { BacklitResponse, Block, Slot, ZoneNode } from '@usebacklit/protocol'

import type { Resource } from '../resources/resource.ts'

/**
 * The context that the handler of a view, a zone or an action gets. It is
 * the `Context` of the call, with `params` typed by the names of the params of
 * the definition, and `args` typed as a tuple of the same length. Its
 * `params` replace the `params` of the `Context`, so a name that the
 * definition does not declare is refused.
 *
 * @example
 * ```ts
 * invoices.view('show', ['id']).use(async (ctx) => findInvoice(ctx.params.id))
 * ```
 */
export type { HandlerContext }

/**
 * The values of the params of a definition, by their names, such as
 * `{ id: string }` for `['id']`.
 */
export type ParamValues<Params extends readonly string[]> = GetParamValuesFor<Params>

/**
 * The values of the args of a definition, in the order of its params, such as
 * `[string]` for `['id']`.
 */
export type ArgValues<Params extends readonly string[]> = GetArgValuesFor<Params>

/**
 * The args that a helper of `ctx` takes for a definition, such as
 * `ctx.redirect(show, [id])`. A definition with no params takes no args, or an
 * empty list.
 */
export type DefinitionArgs<Params extends readonly string[]> = Params extends readonly []
  ? [args?: []]
  : [args: ArgValues<Params>]

/**
 * The content of a view or a zone: one node, or a list of nodes.
 */
export type ContentResult = Block | ZoneNode | Slot

/**
 * What the handler of a view or a zone returns: its content, which the SDK
 * wraps in a `success` response, or a Backlit response of `ctx`, such as
 * `ctx.notFound()`.
 */
export type ViewResult = ContentResult | BacklitResponse

/**
 * The handler of a view or a zone. It reads data, and gives the content of
 * the view or the zone.
 */
export type ContentHandler<Params extends readonly string[]> = (
  ctx: HandlerContext<Params>
) => ViewResult | Promise<ViewResult>

/**
 * The handler of an action. It gets the input of the action, checked by its
 * schema, and gives a Backlit response of `ctx`. A handler that returns
 * nothing gives `success`.
 */
export type ActionHandler<Params extends readonly string[], Input> = (
  ctx: HandlerContext<Params>,
  input: Input
) => BacklitResponse | undefined | Promise<BacklitResponse | undefined>

/**
 * The input of an action with the schema that it declares: the output of a
 * Standard Schema, or `unknown` with no schema.
 */
export type InferActionInput<Schema extends StandardSchemaV1 | undefined> =
  Schema extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<Schema> : unknown

/**
 * A URL that `ctx.redirect` sends the client to, in place of a Backlit view.
 *
 * @example
 * ```ts
 * return ctx.redirect({ url: 'https://example.com/billing' })
 * ```
 */
export type RedirectUrl = { url: string }

/**
 * The kind of a definition of a resource: a view, a zone or an action.
 */
export type DefinitionKind = 'view' | 'zone' | 'action'

/**
 * The module of a resource. Its default export is the resource that
 * `defineResource` gives.
 *
 * @example
 * ```ts
 * const invoices = defineResource('invoices')
 * export default invoices
 * ```
 */
export type ResourceModule = { default: Resource }

/**
 * A map from the name of each resource of an app to the lazy import of its
 * module. The app imports a module the first time that a call needs it.
 *
 * @example
 * ```ts
 * const resources = {
 *   invoices: () => import('#backlit/invoices'),
 * }
 * ```
 */
export type ResourceMap = Record<string, () => Promise<ResourceModule>>

/**
 * The address of a view with no params, which the manifest points to. Its
 * resource is a name of the resources map of the app. Its view is any
 * string: a view that the resource does not define gives a `404`.
 *
 * @example
 * ```ts
 * const home: ViewEntry<typeof resources> = { resource: 'invoices', view: 'index' }
 * ```
 */
export type ViewEntry<Resources extends ResourceMap> = {
  /** The name of the resource, one of the keys of the resources map. */
  resource: NoInfer<keyof Resources & string>
  /** The name of the view in the resource. */
  view: string
}

/**
 * One entry of the navigation of an app. It points to a view with no params.
 *
 * @example
 * ```ts
 * const entry: NavigationEntry<typeof resources> = {
 *   label: 'Invoices',
 *   to: { resource: 'invoices', view: 'index' },
 * }
 * ```
 */
export type NavigationEntry<Resources extends ResourceMap> = {
  /** The text of the entry. */
  label: string
  /** The view that the entry opens. */
  to: ViewEntry<Resources>
}

/**
 * The options of `defineApp`: the title of the app, its resources, the view
 * at its root, and its navigation.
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
export type AppDefinition<Resources extends ResourceMap> = {
  /** The title of the app. */
  title: string
  /** The lazy import of the module of each resource, by its name. */
  resources: Resources
  /** The view that the client renders at its root. */
  home: ViewEntry<Resources>
  /** The entries of the navigation, in their order. */
  navigation: NavigationEntry<Resources>[]
}
