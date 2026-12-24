/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import {
  Context,
  HttpException,
  NotFoundException,
  responseBuilder,
  ValidationException,
} from '@usebacklit/foundation'
import type { ActionSuccessResponse, RedirectResponse, RefreshResponse } from '@usebacklit/protocol'

import type { DefinitionArgs, RedirectUrl } from '../types/resources.ts'
import type { ViewDefinition } from './view_definition.ts'
import type { ZoneDefinition } from './zone_definition.ts'

/**
 * Importing `@usebacklit/sdk` adds response and error helpers to the Foundation
 * `Context` through macros.
 *
 * - Success, redirect and refresh helpers return synchronous `BacklitResponse`
 *   objects stamped with the release version.
 * - Error helpers (`notFound`, `fail`, `validationError`) throw self-handled
 *   exceptions converted into `ErrorResponse` envelopes by `HttpKernel`.
 *
 * Declare the helpers on `@usebacklit/sdk` alongside application extensions to
 * `Context` (decision 0070).
 */
declare module '@usebacklit/sdk' {
  // oxlint-disable-next-line backlit/types-in-types-folder -- this declares the eight macros of the `Context` of `foundation`, and is not a type of `sdk`; T-069 keeps it next to the macros, so that each macro and its declaration change together
  interface Context {
    /**
     * Return an empty 200 success response without navigating away or
     * refreshing. Used by actions.
     *
     * @example
     * ```ts
     * return ctx.success()
     * ```
     */
    success(): ActionSuccessResponse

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
      /* oxlint-disable-next-line typescript/no-explicit-any -- redirect ignores State and ViewDefinition is invariant in State */
      view: ViewDefinition<Params, any>,
      ...args: DefinitionArgs<Params>
    ): RedirectResponse
    redirect(target: RedirectUrl): RedirectResponse

    /**
     * Throw a self-handled 404 `NotFoundException`.
     *
     * @param message - The message of the failure. It is `Not found` by
     *   default
     *
     * @example
     * ```ts
     * ctx.notFound('Invoice not found')
     * ```
     */
    notFound(message?: string): never

    /**
     * Throw a self-handled `HttpException` with the supplied message and
     * HTTP status (defaults to 400).
     *
     * @param message - The message of the failure
     * @param status - The HTTP status of the failure
     *
     * @example
     * ```ts
     * ctx.fail('The invoice is already paid', 409)
     * ```
     */
    fail(message: string, status?: number): never

    /**
     * Throw a self-handled 422 `ValidationException` with messages grouped by
     * field path.
     *
     * @param fields - Validation messages keyed by field path
     * @param message - Optional summary message (defaults to `'Validation failed'`)
     *
     * @example
     * ```ts
     * ctx.validationError({ email: ['The email is already taken'] })
     * ```
     */
    validationError(fields: Record<string, string[]>, message?: string): never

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
    refreshZone<Params extends readonly string[]>(
      /* oxlint-disable-next-line typescript/no-explicit-any -- refreshZone ignores EmbedData and State and ZoneDefinition is invariant in both */
      zone: ZoneDefinition<Params, any, any>,
      ...args: DefinitionArgs<Params>
    ): RefreshResponse
  }
}

/**
 * Return an empty 200 success response without a content payload.
 */
Context.macro('success', function (): ActionSuccessResponse {
  return responseBuilder.actionSuccess()
})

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
      return responseBuilder.redirectToUrl(target.url)
    }

    return responseBuilder.redirectToView(target.resource, target.name, args)
  }
)

/**
 * Throw a self-handled 404 `NotFoundException`.
 *
 * @param message - The message of the failure
 */
Context.macro('notFound', function (message: string = 'Not found'): never {
  throw new NotFoundException(message)
})

/**
 * Throw a self-handled `HttpException` with the supplied message and HTTP
 * status (defaults to 400).
 *
 * @param message - The message of the failure
 * @param status - The HTTP status of the failure
 */
Context.macro('fail', function (message: string, status: number = 400): never {
  throw new HttpException(message, { status })
})

/**
 * Throw a self-handled 422 `ValidationException`.
 *
 * @param fields - Validation messages keyed by field path
 * @param message - Optional summary message
 */
Context.macro(
  'validationError',
  function (fields: Record<string, string[]>, message?: string): never {
    throw new ValidationException(fields, message)
  }
)

/**
 * Ask the client to reload the current page.
 */
Context.macro('refresh', function (): RefreshResponse {
  return responseBuilder.refresh()
})

/**
 * Ask the client to refresh the enclosing zone.
 */
Context.macro('refreshCurrentZone', function (): RefreshResponse {
  return responseBuilder.refreshCurrentZone()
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
    return responseBuilder.refreshZones([
      {
        resource: zone.resource,
        zone: zone.name,
        ...(args.length > 0 && { args: args as string[] }),
      },
    ])
  }
)
