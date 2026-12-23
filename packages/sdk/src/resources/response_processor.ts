/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import { type Context, isStream, responseBuilder } from '@usebacklit/foundation'
import type {
  ActionResponse,
  ActionSuccessResponse,
  HandlerResult,
  Slot,
  ViewResponse,
  ZoneAddress,
  ZoneNode,
  ZoneSuccessResponse,
} from '@usebacklit/foundation/types'

import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type { BlockBuilderContract } from '../types/blocks.ts'
import type { ContentResult } from '../types/resources.ts'

/**
 * Normalizes and validates handler return values into protocol `BacklitResponse`
 * objects, serializes block builders via `[TO_NODE](ctx)`, and unwraps
 * `ZoneNode` values from embedded zone responses.
 *
 * @example
 * ```ts
 * const response = await responseProcessor.processView(ctx, blocks.callout('Paid'))
 * ```
 */
// beacon-allow server-code-placement: "The default is no abstraction. Duplicate code alone is not a reason to make one" — ResponseProcessor owns the single SDK boundary that enforces per-kind handler return rules, serializes block builders, wraps zone nodes, and unwraps embedded zone responses across ViewDefinition, ZoneDefinition, ActionDefinition, and ZoneEmbedBuilder.
export class ResponseProcessor {
  /**
   * Check whether an unknown value implements `BlockBuilderContract`.
   */
  #isBlockBuilder(value: unknown): value is BlockBuilderContract {
    return typeof value === 'object' && value !== null && TO_NODE in value
  }

  /**
   * Verify that a handler returned a single block builder or an array of block
   * builders.
   */
  #assertContent(ctx: Context, value: unknown): ContentResult {
    const isValidContent =
      this.#isBlockBuilder(value) ||
      (Array.isArray(value) && value.every((item) => this.#isBlockBuilder(item)))

    /**
     * Reject raw wire nodes or arbitrary objects returned by views and zones.
     */
    if (!isValidContent) {
      throw new RuntimeException(
        `The ${ctx.kind} "${ctx.resource}.${ctx.name}" must return block builders`
      )
    }

    return value
  }

  /**
   * Serialize one or more block builders into a protocol `Slot`.
   */
  async #serializeBlocks(ctx: Context, content: ContentResult): Promise<Slot> {
    const builders = Array.isArray(content) ? content : [content]
    return Promise.all(builders.map((builder) => builder[TO_NODE](ctx)))
  }

  /**
   * Normalize a view handler’s return value into a `ViewResponse` (rendered
   * blocks or a redirect). Throw `RuntimeException` for disallowed response
   * types such as `refresh`.
   *
   * @param ctx - The request context of the view
   * @param result - Value returned by the view handler
   *
   * @example
   * ```ts
   * const response = await responseProcessor.processView(ctx, blocks.callout('Paid'))
   * ```
   */
  async processView(ctx: Context, result: unknown): Promise<ViewResponse> {
    /**
     * Forward redirects unchanged and reject disallowed Backlit responses.
     */
    if (responseBuilder.isBacklitResponse(result)) {
      if (result.type === 'redirect') {
        debug('view "%s.%s" returned a redirect response', ctx.resource, ctx.name)
        return result
      }

      throw new RuntimeException(
        `The view "${ctx.resource}.${ctx.name}" cannot return a "${result.type}" response`
      )
    }

    const content = await this.#serializeBlocks(ctx, this.#assertContent(ctx, result))
    debug('view "%s.%s" wrapped %d node(s) in a success response', ctx.resource, ctx.name, content.length)
    return responseBuilder.viewSuccess(content)
  }

  /**
   * Normalize a zone handler’s return value into a `ZoneSuccessResponse`
   * carrying the zone’s `ZoneNode`. Throw `RuntimeException` for any returned
   * Backlit response such as `redirect` or `refresh`.
   *
   * @param ctx - The request context of the zone
   * @param target - The resource and zone names from the zone definition
   * @param result - Value returned by the zone handler
   *
   * @example
   * ```ts
   * const response = await responseProcessor.processZone(
   *   ctx,
   *   { resource: 'invoices', zone: 'totals' },
   *   blocks.callout('Totals')
   * )
   * ```
   */
  async processZone(
    ctx: Context,
    target: Pick<ZoneAddress, 'resource' | 'zone'>,
    result: unknown
  ): Promise<ZoneSuccessResponse> {
    /**
     * Zones return block builders only; errors are thrown as exceptions.
     */
    if (responseBuilder.isBacklitResponse(result)) {
      throw new RuntimeException(
        `The zone "${target.resource}.${target.zone}" cannot return a "${result.type}" response`
      )
    }

    const content = await this.#serializeBlocks(ctx, this.#assertContent(ctx, result))
    const address: ZoneAddress = {
      resource: target.resource,
      zone: target.zone,
      ...(ctx.args.length > 0 && { args: [...ctx.args] }),
    }

    debug('zone "%s.%s" rendered a zone node', target.resource, target.zone)
    return responseBuilder.zoneSuccess({ kind: 'zone', address, slots: { content } })
  }

  /**
   * Normalize an action handler’s return value into an `ActionResponse`
   * (empty success, redirect, or refresh). Throw `RuntimeException` if the
   * action returns content blocks or an unexpected value.
   *
   * @param ctx - The request context of the action
   * @param result - Value returned by the action handler
   *
   * @example
   * ```ts
   * const response = responseProcessor.processAction(ctx, undefined)
   * ```
   */
  processAction(ctx: Context, result: unknown): ActionResponse {
    /**
     * Default an empty return to an empty success response.
     */
    if (result === undefined) {
      debug('action "%s.%s" returned nothing, defaulting to success', ctx.resource, ctx.name)
      return responseBuilder.actionSuccess()
    }

    /**
     * Validate explicit Backlit responses returned by actions.
     */
    if (responseBuilder.isBacklitResponse(result)) {
      const isRedirectOrRefresh = result.type === 'redirect' || result.type === 'refresh'
      if (isRedirectOrRefresh) {
        return result
      }

      const isEmptySuccess = result.type === 'success' && result.content === undefined
      if (isEmptySuccess) {
        return result as ActionSuccessResponse
      }

      throw new RuntimeException(
        `The action "${ctx.resource}.${ctx.name}" cannot return a "${result.type}" response${result.type === 'success' ? ' with content' : ''}`
      )
    }

    throw new RuntimeException(
      `The action "${ctx.resource}.${ctx.name}" must return a response or nothing`
    )
  }

  /**
   * Extract the rendered `ZoneNode` from an embedded zone’s `HandlerResult`.
   *
   * @param response - Result returned by `HandlerExecutor.executeChild`
   * @param zoneLabel - The `resource.zone` identifier for error reporting
   *
   * @example
   * ```ts
   * const node = responseProcessor.unwrapZoneNode(response, 'invoices.payments')
   * ```
   */
  unwrapZoneNode(response: HandlerResult, zoneLabel: string): ZoneNode {
    const isZoneResponse =
      !isStream(response) &&
      response.type === 'success' &&
      response.content !== undefined &&
      response.content.length === 1 &&
      response.content[0]?.kind === 'zone'

    /**
     * Reject anything other than a single-node zone success response.
     */
    if (!isZoneResponse) {
      throw new RuntimeException(`Embedded zone "${zoneLabel}" did not return a zone node`)
    }

    const [zoneNode] = response.content as [ZoneNode]
    return zoneNode
  }
}

/**
 * Shared SDK response processor instance.
 */
export const responseProcessor = new ResponseProcessor()
