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
  Slot,
  SuccessResponse,
} from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type { ContentResult, DefinitionArgs, RedirectUrl } from '../types/resources.ts'
import type { ViewDefinition } from './view_definition.ts'
import type { ZoneDefinition } from './zone_definition.ts'

/**
 * Importing `@usebacklit/sdk` adds response helpers to the Foundation `Context`
 * through macros. Views, zones, actions and middleware can call them to create
 * responses that include the package version.
 *
 * Declare the helpers on `@usebacklit/sdk` alongside application extensions to
 * `Context` (decision 0070). TypeScript may keep declarations separate when
 * they target different modules. The SDK path in `tsconfig.json` resolves to
 * `src/main.ts`.
 */
declare module '@usebacklit/sdk' {
  // oxlint-disable-next-line backlit/types-in-types-folder -- this declares the seven macros of the `Context` of `foundation`, and is not a type of `sdk`; T-069 keeps it next to the macros, so that each macro and its declaration change together
  interface Context {
    /**
     * Return success without navigating away. Views and zones can include a
     * single block builder or a list of block builders.
     *
     * @param content - The content of a view or a zone
     *
     * @example
     * ```ts
     * return await ctx.success(blocks.callout('Paid'))
     * ```
     */
    success(content?: ContentResult): Promise<SuccessResponse>

    /**
     * Redirect the client to a view with the supplied arguments or to a URL.
     *
     * @param view - The view to go to
     * @param args - View arguments in parameter order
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
     * Return a 404 error response.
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
     * Return an error with the supplied message and HTTP status. The status
     * defaults to 400.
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
     * Ask the client to reload the current page.
     *
     * @example
     * ```ts
     * return ctx.refresh()
     * ```
     */
    refresh(): RefreshResponse

    /**
     * Ask the client to refresh the enclosing zone. Falls back to reloading the
     * current view when triggered outside any zone.
     *
     * @example
     * ```ts
     * return ctx.refreshCurrentZone()
     * ```
     */
    refreshCurrentZone(): RefreshResponse

    /**
     * Refresh every mounted instance of the specified zone matching its
     * address.
     *
     * @param zone - The zone to reload
     * @param args - Zone arguments in parameter order
     *
     * @example
     * ```ts
     * return ctx.refreshZone(payments, [ctx.params.id])
     * ```
     */
    refreshZone<Params extends readonly string[], EmbedData = undefined>(
      zone: ZoneDefinition<Params, EmbedData>,
      ...args: DefinitionArgs<Params>
    ): RefreshResponse
  }
}

/**
 * Package version included in every Backlit response.
 */
const backlit = packageJson.version

/**
 * Serialize view or zone block builders into protocol nodes and return a
 * success response. Actions can return success without content.
 *
 * @param content - The content of a view or a zone
 */
Context.macro(
  'success',
  async function (this: Context, content?: ContentResult): Promise<SuccessResponse> {
    /**
     * Return success without a content payload.
     */
    if (content === undefined) {
      debug('building empty success response for %s "%s.%s"', this.kind, this.resource, this.name)
      return { backlit, type: 'success', status: 200 }
    }

    const builders = Array.isArray(content) ? content : [content]
    debug(
      'building success response with %d block(s) for %s "%s.%s"',
      builders.length,
      this.kind,
      this.resource,
      this.name
    )

    const nodes: Slot = await Promise.all(builders.map((builder) => builder[TO_NODE](this)))

    return {
      backlit,
      type: 'success',
      status: 200,
      content: nodes,
    }
  }
)

/**
 * Redirect the client to a view with the supplied arguments or to a URL.
 *
 * @param target - The view to go to, or the URL
 * @param args - View arguments in parameter order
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
 * Return a 404 error response.
 *
 * @param message - The message of the failure
 */
Context.macro('notFound', function (message: string = 'Not found'): ErrorResponse {
  return { backlit, type: 'error', status: 404, message }
})

/**
 * Return an error with the supplied message and HTTP status. The status
 * defaults to 400.
 *
 * @param message - The message of the failure
 * @param status - The HTTP status of the failure
 */
Context.macro('fail', function (message: string, status: number = 400): ErrorResponse {
  return { backlit, type: 'error', status, message }
})

/**
 * Ask the client to reload the current page.
 */
Context.macro('refresh', function (): RefreshResponse {
  return { backlit, type: 'refresh', status: 200 }
})

/**
 * Ask the client to refresh the enclosing zone.
 */
Context.macro('refreshCurrentZone', function (): RefreshResponse {
  return { backlit, type: 'refresh', status: 200, scope: 'zone' }
})

/**
 * Refresh every mounted instance of the specified zone matching its address.
 *
 * @param zone - The zone to reload
 * @param args - Zone arguments in parameter order
 */
Context.macro(
  'refreshZone',
  function (
    zone: Pick<ZoneDefinition, 'resource' | 'name'>,
    args: readonly string[] = []
  ): RefreshResponse {
    return {
      backlit,
      type: 'refresh',
      status: 200,
      zones: [
        {
          resource: zone.resource,
          zone: zone.name,
          ...(args.length > 0 && { args: [...args] }),
        },
      ],
    }
  }
)
