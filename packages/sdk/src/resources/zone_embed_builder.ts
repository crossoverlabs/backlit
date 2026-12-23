/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException, RuntimeException } from '@poppinss/exception'
import { type Context, EmbedId, HandlerExecutor } from '@usebacklit/foundation'
import type { EmbedNode, Slot, ZoneAddress } from '@usebacklit/protocol'

import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type { BlockBuilderContract } from '../types/blocks.ts'
import type { EmbedArgs, ZoneContext } from '../types/resources.ts'
import { handlerResultSerializer } from './handler_result_serializer.ts'
import type { ZoneDefinition } from './zone_definition.ts'

/**
 * Stack frame patterns belonging to `ZoneEmbedBuilder` and `BlocksFactory.embed`
 * that are stripped so captured call sites point directly to user code.
 */
const INTERNAL_CALL_SITE_PATTERNS = [
  /^\s*at\s+(?:ZoneEmbedBuilder\.)?#captureCallSite\b/,
  /^\s*at\s+new ZoneEmbedBuilder\b/,
  /^\s*at\s+ZoneEmbedBuilder\.clone\b/,
  /^\s*at\s+BlocksFactory\.embed\b/,
  /[/\\]zone_embed_builder\.(?:ts|js)\b/,
  /[/\\]blocks_factory\.(?:ts|js)\b/,
]

/**
 * Builds an `EmbedNode` carrying a deterministic `embedId` by validating
 * uniqueness against `ctx.embedIds`, running `ZoneDefinition.execute` through
 * `HandlerExecutor.executeChild` (which forwards `embedId`, clones
 * `ctx.zonesReference`, attaches optional preloaded `embedData`, enforces the
 * zone’s private-by-default authentication check, and maps `ctx.params`), and
 * unwrapping its rendered `Slot` via `handlerResultSerializer`.
 *
 * Any exception thrown by duplicate embed detection, authentication, cycle
 * detection, or the zone handler (including self-handled errors such as
 * `UnauthorizedException` or `NotFoundException`) propagates directly to the
 * request’s error boundary.
 */
export class ZoneEmbedBuilder<
  Params extends readonly string[] = readonly string[],
  EmbedData = undefined,
> implements BlockBuilderContract<EmbedNode> {
  /**
   * The zone definition executed during serialization.
   */
  #zone: ZoneDefinition

  /**
   * Path arguments passed to the zone in declaration order.
   */
  #args: readonly string[]

  /**
   * Optional preloaded data assigned onto `childCtx.embedData`.
   */
  #embedData: unknown

  /**
   * Optional author-supplied key overriding the default hashed embed identity.
   */
  #key: string | undefined

  /**
   * Stripped stack trace captured when this embed builder was created so
   * duplicate embed errors point back to the embed call site.
   */
  #callSite: string | undefined

  /**
   * @param zone - The zone definition to embed
   * @param rest - Zone arguments in parameter order and optional preloaded data
   *
   * @example
   * ```ts
   * const embedded = new ZoneEmbedBuilder(payments, ['42'], invoice)
   * ```
   */
  constructor(zone: ZoneDefinition<Params, EmbedData>, ...rest: EmbedArgs<Params, EmbedData>) {
    const [args, embedData] = rest as readonly [(readonly string[])?, unknown?]
    const normalizedArgs = args === undefined ? [] : [...args]

    /**
     * Every zone parameter is required at runtime as well as compile time.
     */
    if (normalizedArgs.length !== zone.params.length) {
      throw new InvalidArgumentsException(
        `Zone "${zone.resource}.${zone.name}" expects ${zone.params.length} argument(s), received ${normalizedArgs.length}`
      )
    }

    this.#zone = zone as unknown as ZoneDefinition
    this.#args = normalizedArgs
    this.#embedData = embedData
    this.#callSite = this.#captureCallSite()
  }

  /**
   * Assign an explicit key to disambiguate this embed from sibling embeds of
   * the same zone. Top-level embeds use the key verbatim as their `embedId`;
   * nested embeds hash the key with their parent’s `embedId`.
   *
   * Throws `InvalidArgumentsException` when `key` does not match
   * `^[A-Za-z0-9_-]+$`.
   *
   * @param key - URL-safe embed key matching `^[A-Za-z0-9_-]+$`
   *
   * @example
   * ```ts
   * const left = blocks.embed(totals).key('left')
   * ```
   */
  key(key: string): this {
    /**
     * Validate the explicit key immediately so invalid keys fail at the call site.
     */
    if (!EmbedId.isValid(key)) {
      throw new InvalidArgumentsException(
        `Invalid embed key "${key}" for zone "${this.#zone.resource}.${this.#zone.name}". Use only letters, numbers, hyphens and underscores`
      )
    }

    debug('set embed key "%s" on zone "%s.%s"', key, this.#zone.resource, this.#zone.name)
    this.#key = key
    return this
  }

  /**
   * Return an independent copy with the same zone, arguments, embed data and
   * explicit key.
   *
   * @example
   * ```ts
   * const copy = embedded.clone()
   * ```
   */
  clone(): ZoneEmbedBuilder {
    const copy = new ZoneEmbedBuilder(
      this.#zone as unknown as ZoneDefinition<readonly string[], unknown>,
      [...this.#args],
      this.#embedData
    )

    if (this.#key !== undefined) {
      copy.key(this.#key)
    }

    return copy
  }

  /**
   * Resolve this embed’s deterministic `embedId`, verify uniqueness across the
   * request tree, execute the embedded zone through
   * `HandlerExecutor.executeChild`, and emit an `EmbedNode`.
   *
   * @param ctx - The parent request context
   *
   * @example
   * ```ts
   * const node = await embedded[TO_NODE](ctx)
   * ```
   */
  // beacon-allow server-api-design: "turn it into a plain object with `toJSON()` before the package uses it" — Backlit block builders serialize asynchronously with request `Context` via `[TO_NODE](ctx)` rather than synchronous `toJSON()` so embedded zones run against the request context.
  async [TO_NODE](ctx: Context): Promise<EmbedNode> {
    const address: ZoneAddress = {
      resource: this.#zone.resource,
      zone: this.#zone.name,
      ...(this.#args.length > 0 && { args: [...this.#args] }),
    }
    const embedId = this.#resolveEmbedId(ctx, address)
    this.#claimEmbedId(ctx, embedId)
    const content = await this.#renderContent(ctx, embedId)

    debug('rendered embedded zone "%s.%s" as "%s"', this.#zone.resource, this.#zone.name, embedId)
    return {
      kind: 'embed',
      id: embedId,
      address,
      slots: { content },
    }
  }

  /**
   * Capture the stack trace at construction and strip internal
   * `ZoneEmbedBuilder` and `BlocksFactory.embed` frames so duplicate embed
   * errors point directly to user code.
   */
  #captureCallSite(): string | undefined {
    const rawStack = new Error().stack

    /**
     * Leave the call site empty if the runtime omits stack traces.
     */
    if (rawStack === undefined) {
      return undefined
    }

    const lines = rawStack.split('\n')
    const firstLine = lines[0]
    const hasErrorHeader = firstLine !== undefined && !firstLine.trimStart().startsWith('at ')
    const frameLines = hasErrorHeader ? lines.slice(1) : lines

    /**
     * Skip leading frames belonging to `ZoneEmbedBuilder` and `BlocksFactory.embed`.
     */
    const firstUserFrameIndex = frameLines.findIndex(
      (line) => !INTERNAL_CALL_SITE_PATTERNS.some((pattern) => pattern.test(line))
    )

    if (firstUserFrameIndex === -1) {
      return undefined
    }

    return frameLines.slice(firstUserFrameIndex).join('\n')
  }

  /**
   * Compute the deterministic embed ID for this embed from the parent embed ID,
   * optional explicit key and zone address.
   */
  #resolveEmbedId(ctx: Context, address: ZoneAddress): string {
    /**
     * Nested embeds hash the parent embed ID with the explicit key or child address.
     */
    if (ctx.embedId !== undefined) {
      const parentId = new EmbedId(ctx.embedId)
      const childId =
        this.#key !== undefined
          ? parentId.childFromKey(this.#key)
          : parentId.childFromAddress(address)
      return childId.toString()
    }

    /**
     * Top-level embeds with an explicit key preserve the key verbatim.
     */
    if (this.#key !== undefined) {
      return this.#key
    }

    return EmbedId.fromAddress(address).toString()
  }

  /**
   * Claim `embedId` in `ctx.embedIds` or throw `RuntimeException` with the
   * captured call-site stack when another embed in the same request already
   * claimed it.
   */
  #claimEmbedId(ctx: Context, embedId: string): void {
    /**
     * Reject duplicate embed IDs before running the zone handler.
     */
    if (ctx.embedIds.has(embedId)) {
      debug(
        'duplicate embed ID "%s" for zone "%s.%s"',
        embedId,
        this.#zone.resource,
        this.#zone.name
      )
      const error = new RuntimeException(
        `Duplicate embed ID "${embedId}" for zone "${this.#zone.resource}.${this.#zone.name}". Pass a unique .key() to blocks.embed()`
      )
      if (this.#callSite !== undefined) {
        error.stack = `${error.name}: ${error.message}\n${this.#callSite}`
      }
      throw error
    }

    ctx.embedIds.add(embedId)
  }

  /**
   * Execute the embedded zone through `HandlerExecutor.executeChild` and
   * unwrap its rendered `Slot`.
   */
  async #renderContent(ctx: Context, embedId: string): Promise<Slot> {
    const executor = new HandlerExecutor(
      {
        kind: 'zone',
        resource: this.#zone.resource,
        name: this.#zone.name,
        args: this.#args as string[],
      },
      {
        isPublic: this.#zone.isPublic,
        params: this.#zone.params,
        execute: (childCtx) => this.#zone.execute(childCtx as ZoneContext),
      }
    )

    const response = await executor.executeChild(ctx, {
      embedId,
      ...(this.#embedData !== undefined && { embedData: this.#embedData }),
    })

    return handlerResultSerializer.unwrapZoneContent(response, {
      resource: this.#zone.resource,
      zone: this.#zone.name,
    })
  }
}
