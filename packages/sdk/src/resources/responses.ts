/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Context } from '@usebacklit/foundation'
import type {
  ErrorResponse,
  RedirectResponse,
  RefreshResponse,
  SuccessResponse,
} from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import type { ContentResult, DefinitionArgs, RedirectUrl } from '../types/resources.ts'
import type { ViewDefinition } from './view_definition.ts'
import type { ZoneDefinition } from './zone_definition.ts'

/**
 * The helpers of `ctx` that make a Backlit response with the release version
 * of the packages. A view, a zone, an action and a middleware use them. `sdk`
 * adds them to the `Context` of `foundation` as macros, when an app imports
 * `@usebacklit/sdk`.
 *
 * They are declared on `@usebacklit/sdk`, the module on which an app declares
 * its own members of `Context` (decision 0070). Two declarations of one class
 * through two modules, `@usebacklit/foundation` and `@usebacklit/sdk`, do not
 * always merge into one type. The `paths` of `tsconfig.json` point
 * `@usebacklit/sdk` at `src/main.ts`.
 */
declare module '@usebacklit/sdk' {
  // oxlint-disable-next-line backlit/types-in-types-folder -- this declares the six macros of the `Context` of `foundation`, and is not a type of `sdk`; T-069 keeps it next to the macros, so that each macro and its declaration change together
  interface Context {
    /**
     * Gives a `success` response: the call worked, and the person stays
     * where they are. A view or a zone gives its content in it, one node or
     * a list of nodes.
     *
     * @param content - The content of a view or a zone
     *
     * @example
     * ```ts
     * return ctx.success(note.title('Paid'))
     * ```
     */
    success(content?: ContentResult): SuccessResponse

    /**
     * Gives a `redirect` response to a view of a resource, with the values
     * of its args, or to a URL.
     *
     * @param view - The view to go to
     * @param args - The values of the args of the view, one for each param
     *
     * @example
     * ```ts
     * return ctx.redirect(show, [ctx.params.id])
     * return ctx.redirect({ url: 'https://example.com/billing' })
     * ```
     */
    redirect<Params extends readonly string[]>(
      view: ViewDefinition<Params>,
      ...args: DefinitionArgs<Params>
    ): RedirectResponse
    redirect(target: RedirectUrl): RedirectResponse

    /**
     * Gives an `error` response with status `404`.
     *
     * @param message - The message of the failure. It is `Not found` by
     *   default
     *
     * @example
     * ```ts
     * return ctx.notFound('Invoice not found')
     * ```
     */
    notFound(message?: string): ErrorResponse

    /**
     * Gives an `error` response with a message, and status `400` by default.
     *
     * @param message - The message of the failure
     * @param status - The HTTP status of the failure
     *
     * @example
     * ```ts
     * return ctx.fail('The invoice is already paid', 409)
     * ```
     */
    fail(message: string, status?: number): ErrorResponse

    /**
     * Gives a `refresh` response: the client reloads the page.
     *
     * @example
     * ```ts
     * return ctx.refresh()
     * ```
     */
    refresh(): RefreshResponse

    /**
     * Gives a `refresh` response that names one zone: the client reloads
     * only that zone. The zone is named by its default ID for the values of
     * its args.
     *
     * @param zone - The zone to reload
     * @param args - The values of the args of the zone, one for each param
     *
     * @example
     * ```ts
     * return ctx.refreshZone(payments, [ctx.params.id])
     * ```
     */
    refreshZone<Params extends readonly string[]>(
      zone: ZoneDefinition<Params>,
      ...args: DefinitionArgs<Params>
    ): RefreshResponse
  }
}

/**
 * The release version of the packages, which each Backlit response carries
 */
const backlit = packageJson.version

/**
 * Gives a `success` response, with the content of a view or a zone as a list
 * of nodes, or with no content for an action.
 *
 * @param content - The content of a view or a zone
 */
Context.macro('success', function (content?: ContentResult): SuccessResponse {
  /**
   * An action gives no content
   */
  if (content === undefined) {
    return { backlit, type: 'success', status: 200 }
  }

  return {
    backlit,
    type: 'success',
    status: 200,
    content: Array.isArray(content) ? content : [content],
  }
})

/**
 * Gives a `redirect` response to a view of a resource with the values of its
 * args, or to a URL.
 *
 * @param target - The view to go to, or the URL
 * @param args - The values of the args of the view, one for each param
 */
Context.macro(
  'redirect',
  function (
    target: Pick<ViewDefinition, 'resource' | 'name'> | RedirectUrl,
    args: readonly string[] = []
  ): RedirectResponse {
    /**
     * A URL outside Backlit
     */
    if ('url' in target) {
      return { backlit, type: 'redirect', status: 200, to: { url: target.url } }
    }

    return {
      backlit,
      type: 'redirect',
      status: 200,
      to: { resource: target.resource, view: target.name, args: [...args] },
    }
  }
)

/**
 * Gives an `error` response with status `404`.
 *
 * @param message - The message of the failure
 */
Context.macro('notFound', function (message: string = 'Not found'): ErrorResponse {
  return { backlit, type: 'error', status: 404, message }
})

/**
 * Gives an `error` response with a message, and status `400` by default.
 *
 * @param message - The message of the failure
 * @param status - The HTTP status of the failure
 */
Context.macro('fail', function (message: string, status: number = 400): ErrorResponse {
  return { backlit, type: 'error', status, message }
})

/**
 * Gives a `refresh` response: the client reloads the page.
 */
Context.macro('refresh', function (): RefreshResponse {
  return { backlit, type: 'refresh', status: 200 }
})

/**
 * Gives a `refresh` response that names one zone by its default ID for the
 * values of its args.
 *
 * @param zone - The zone to reload
 * @param args - The values of the args of the zone, one for each param
 */
Context.macro(
  'refreshZone',
  function (
    zone: Pick<ZoneDefinition, 'defaultIdFor'>,
    args: readonly string[] = []
  ): RefreshResponse {
    return { backlit, type: 'refresh', status: 200, zones: [zone.defaultIdFor([...args])] }
  }
)
