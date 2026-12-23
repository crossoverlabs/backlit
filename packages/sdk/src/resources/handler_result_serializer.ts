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

/**
 * Converts handler return values into protocol `BacklitResponse` objects,
 * serializes block builders via `[TO_NODE](ctx)`, and unwraps `ZoneNode`
 * values from embedded zone responses.
 *
 * @example
 * ```ts
 * const response = await handlerResultSerializer.toViewResponse(ctx, blocks.callout('Paid'))
 * ```
 */
// beacon-allow server-code-placement: "The default is no abstraction. Duplicate code alone is not a reason to make one" — HandlerResultSerializer owns the single SDK boundary that enforces per-kind handler return rules, serializes block builders, wraps zone nodes, and unwraps embedded zone responses across ViewDefinition, ZoneDefinition, ActionDefinition, and ZoneEmbedBuilder.
export class HandlerResultSerializer {
  /**
   * Check whether an unknown value implements `BlockBuilderContract`.
   */
  #isBlockBuilder(value: unknown): value is BlockBuilderContract {
    return typeof value === 'object' && value !== null && TO_NODE in value
  }

  /**
   * Verify that a handler returned one block builder or an array of block
   * builders and return them as a flat array.
   */
  #normalizeBlockBuilders(ctx: Context, value: unknown): BlockBuilderContract[] {
    if (this.#isBlockBuilder(value)) {
      return [value]
    }

    const isBlockBuilderArray =
      Array.isArray(value) && value.every((item) => this.#isBlockBuilder(item))

    /**
     * Reject raw wire nodes or arbitrary objects returned by views and zones.
     */
    if (!isBlockBuilderArray) {
      throw new RuntimeException(
        `The ${ctx.kind} "${ctx.resource}.${ctx.name}" must return block builders`
      )
    }

    return value
  }

  /**
   * Serialize block builders into a protocol `Slot`.
   */
  async #serializeBlocks(ctx: Context, builders: readonly BlockBuilderContract[]): Promise<Slot> {
    return Promise.all(builders.map((builder) => builder[TO_NODE](ctx)))
  }

  /**
   * Convert a view handler’s return value into a `ViewResponse` (rendered
   * blocks or a redirect). Throw `RuntimeException` for disallowed response
   * types such as `refresh`.
   *
   * @param ctx - The request context of the view
   * @param handlerResult - Value returned by the view handler
   *
   * @example
   * ```ts
   * const response = await handlerResultSerializer.toViewResponse(ctx, blocks.callout('Paid'))
   * ```
   */
  async toViewResponse(ctx: Context, handlerResult: unknown): Promise<ViewResponse> {
    /**
     * Forward redirects unchanged and reject disallowed Backlit responses.
     */
    if (responseBuilder.isBacklitResponse(handlerResult)) {
      if (handlerResult.type === 'redirect') {
        debug('view "%s.%s" returned a redirect response', ctx.resource, ctx.name)
        return handlerResult
      }

      throw new RuntimeException(
        `The view "${ctx.resource}.${ctx.name}" cannot return a "${handlerResult.type}" response`
      )
    }

    const builders = this.#normalizeBlockBuilders(ctx, handlerResult)
    const content = await this.#serializeBlocks(ctx, builders)
    debug(
      'view "%s.%s" wrapped %d node(s) in a success response',
      ctx.resource,
      ctx.name,
      content.length
    )
    return responseBuilder.viewSuccess(content)
  }

  /**
   * Convert a zone handler’s return value into a `ZoneSuccessResponse`
   * carrying the zone’s `ZoneNode`. Throw `RuntimeException` for any returned
   * Backlit response such as `redirect` or `refresh`.
   *
   * @param ctx - The request context of the zone
   * @param zoneAddress - The resource and zone names from the zone definition
   * @param handlerResult - Value returned by the zone handler
   *
   * @example
   * ```ts
   * const response = await handlerResultSerializer.toZoneResponse(
   *   ctx,
   *   { resource: 'invoices', zone: 'totals' },
   *   blocks.callout('Totals')
   * )
   * ```
   */
  async toZoneResponse(
    ctx: Context,
    zoneAddress: Pick<ZoneAddress, 'resource' | 'zone'>,
    handlerResult: unknown
  ): Promise<ZoneSuccessResponse> {
    /**
     * Zones return block builders only; errors are thrown as exceptions.
     */
    if (responseBuilder.isBacklitResponse(handlerResult)) {
      throw new RuntimeException(
        `The zone "${zoneAddress.resource}.${zoneAddress.zone}" cannot return a "${handlerResult.type}" response`
      )
    }

    const builders = this.#normalizeBlockBuilders(ctx, handlerResult)
    const content = await this.#serializeBlocks(ctx, builders)
    const address: ZoneAddress = {
      resource: zoneAddress.resource,
      zone: zoneAddress.zone,
      ...(ctx.args.length > 0 && { args: [...ctx.args] }),
    }

    debug('zone "%s.%s" rendered a zone node', zoneAddress.resource, zoneAddress.zone)
    return responseBuilder.zoneSuccess({ kind: 'zone', address, slots: { content } })
  }

  /**
   * Convert an action handler’s return value into an `ActionResponse` (empty
   * success, redirect, or refresh). Throw `RuntimeException` if the action
   * returns content blocks or an unexpected value.
   *
   * @param ctx - The request context of the action
   * @param handlerResult - Value returned by the action handler
   *
   * @example
   * ```ts
   * const response = handlerResultSerializer.toActionResponse(ctx, undefined)
   * ```
   */
  toActionResponse(ctx: Context, handlerResult: unknown): ActionResponse {
    /**
     * Default an empty return to an empty success response.
     */
    if (handlerResult === undefined) {
      debug('action "%s.%s" returned nothing, defaulting to success', ctx.resource, ctx.name)
      return responseBuilder.actionSuccess()
    }

    /**
     * Validate explicit Backlit responses returned by actions.
     */
    if (responseBuilder.isBacklitResponse(handlerResult)) {
      const isRedirectOrRefresh =
        handlerResult.type === 'redirect' || handlerResult.type === 'refresh'
      if (isRedirectOrRefresh) {
        return handlerResult
      }

      const isEmptySuccess = handlerResult.type === 'success' && handlerResult.content === undefined
      if (isEmptySuccess) {
        return handlerResult as ActionSuccessResponse
      }

      throw new RuntimeException(
        `The action "${ctx.resource}.${ctx.name}" cannot return a "${handlerResult.type}" response${handlerResult.type === 'success' ? ' with content' : ''}`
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
   * @param zoneAddress - The resource and zone names of the embedded zone
   *
   * @example
   * ```ts
   * const node = handlerResultSerializer.unwrapZoneNode(response, {
   *   resource: 'invoices',
   *   zone: 'payments',
   * })
   * ```
   */
  unwrapZoneNode(
    response: HandlerResult,
    zoneAddress: Pick<ZoneAddress, 'resource' | 'zone'>
  ): ZoneNode {
    const hasSingleZoneNode =
      !isStream(response) &&
      response.type === 'success' &&
      response.content !== undefined &&
      response.content.length === 1 &&
      response.content[0]?.kind === 'zone'

    /**
     * Reject anything other than a single-node zone success response.
     */
    if (!hasSingleZoneNode) {
      throw new RuntimeException(
        `Embedded zone "${zoneAddress.resource}.${zoneAddress.zone}" did not return a zone node`
      )
    }

    const [zoneNode] = response.content as [ZoneNode]
    return zoneNode
  }
}

/**
 * Shared SDK handler result serializer instance.
 */
export const handlerResultSerializer = new HandlerResultSerializer()
