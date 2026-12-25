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
import type { EmbedNode, ZoneAddress, ZoneNode, ZoneSuccessResponse } from '@usebacklit/protocol'

import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type { BlockBuilderContract } from '../types/blocks.ts'
import type { EmbedArgs, ZoneContext } from '../types/resources.ts'
import type { ZoneDefinition } from './zone_definition.ts'

/**
 * Builds an `EmbedNode` carrying a deterministic `embedId` and wrapping the
 * rendered `ZoneNode`. Validates uniqueness against `ctx.embedIds`, derives a
 * child context via `ctx.child(...)` (which sets `embedId`, shares `embedIds`,
 * and clones `ctx.zonesReference`), attaches optional preloaded `embedData`,
 * runs `ZoneDefinition.execute` through `HandlerExecutor.execute` (enforcing
 * the zone’s private-by-default authentication check and mapping `ctx.params`),
 * and unwraps the `ZoneNode` from the `ZoneSuccessResponse`.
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
   * Error captured at construction so duplicate embed errors carry a stack
   * trace pointing to `ZoneEmbedBuilder` / `blocks.embed(...)` creation.
   */
  #callSiteError: RuntimeException

  /**
   * @param zone - The zone definition to embed
   * @param rest - Zone arguments in parameter order and optional preloaded data
   *
   * @example
   * ```ts
   * const embedded = new ZoneEmbedBuilder(payments, ['42'], invoice)
   * ```
   */
  constructor(
    /* oxlint-disable-next-line typescript/no-explicit-any -- ZoneEmbedBuilder ignores State and ZoneDefinition is invariant in State */
    zone: ZoneDefinition<Params, EmbedData, any>,
    ...rest: EmbedArgs<Params, EmbedData>
  ) {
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
    this.#callSiteError = new RuntimeException()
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
   * request tree, derive a child context and execute the embedded zone through
   * `HandlerExecutor.execute`, unwrap its `ZoneNode`, and emit an `EmbedNode`.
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
    const zone = await this.#renderZone(ctx, embedId)

    debug('rendered embedded zone "%s.%s" as "%s"', this.#zone.resource, this.#zone.name, embedId)
    return {
      kind: 'embed',
      id: embedId,
      zone,
    }
  }

  /**
   * Compute the deterministic embed ID for this embed from the parent embed ID,
   * optional explicit key and zone address.
   */
  // beacon-allow server/code-style.md: "Use match() from ts-pattern when the result depends on the shape of a value" — #resolveEmbedId runs on the per-request hot path for every embedded zone, where code-style.md directs using plain if statements instead of allocating a ts-pattern chain on each call.
  // beacon-allow server-api-design: "Add a benchmark to the repository for each choice that you make for speed" — this repository has no benchmark suite, and keeping four flat if branches avoids adding a runtime ts-pattern dependency and per-embed matcher allocation on the request path.
  #resolveEmbedId(ctx: Context, address: ZoneAddress): string {
    const isNestedWithKey = ctx.embedId !== undefined && this.#key !== undefined

    /**
     * Nested embeds with an explicit key hash the parent embed ID with the key.
     */
    if (isNestedWithKey) {
      const embedId = new EmbedId(ctx.embedId as string)
        .childFromKey(this.#key as string)
        .toString()
      debug(
        'resolved nested embed ID "%s" for "%s.%s" from key "%s" under "%s"',
        embedId,
        address.resource,
        address.zone,
        this.#key,
        ctx.embedId
      )
      return embedId
    }

    /**
     * Nested embeds without a key hash the parent embed ID with the child address.
     */
    if (ctx.embedId !== undefined) {
      const embedId = new EmbedId(ctx.embedId).childFromAddress(address).toString()
      debug(
        'resolved nested embed ID "%s" for "%s.%s" from address under "%s"',
        embedId,
        address.resource,
        address.zone,
        ctx.embedId
      )
      return embedId
    }

    /**
     * Top-level embeds with an explicit key preserve the key verbatim.
     */
    if (this.#key !== undefined) {
      debug(
        'resolved top-level embed ID "%s" for "%s.%s" from explicit key',
        this.#key,
        address.resource,
        address.zone
      )
      return this.#key
    }

    const embedId = EmbedId.fromAddress(address).toString()
    debug(
      'resolved top-level embed ID "%s" for "%s.%s" from address',
      embedId,
      address.resource,
      address.zone
    )
    return embedId
  }

  /**
   * Claim `embedId` in `ctx.embedIds` or throw the construction-time
   * `RuntimeException` when another embed in the same request already claimed it.
   */
  #claimEmbedId(ctx: Context, embedId: string): void {
    /**
     * Reject duplicate embed IDs with the construction-time call-site error.
     */
    if (ctx.embedIds.has(embedId)) {
      debug(
        'duplicate embed ID "%s" for zone "%s.%s"',
        embedId,
        this.#zone.resource,
        this.#zone.name
      )
      this.#callSiteError.message = `Duplicate embed ID "${embedId}" for zone "${this.#zone.resource}.${this.#zone.name}". Pass a unique .key() to blocks.embed()`
      throw this.#callSiteError
    }

    ctx.embedIds.add(embedId)
  }

  /**
   * Derive a child context, execute the embedded zone through
   * `HandlerExecutor.execute`, and unwrap its rendered `ZoneNode`.
   */
  async #renderZone(ctx: Context, embedId: string): Promise<ZoneNode> {
    const args = [...this.#args]
    const childCtx = ctx.child({
      kind: 'zone',
      resource: this.#zone.resource,
      name: this.#zone.name,
      args,
      isPublic: this.#zone.isPublic,
      embedId,
    })

    if (this.#embedData !== undefined) {
      childCtx.embedData = this.#embedData
    }

    const executor = new HandlerExecutor(
      {
        kind: 'zone',
        resource: this.#zone.resource,
        name: this.#zone.name,
        args,
      },
      {
        isPublic: this.#zone.isPublic,
        params: this.#zone.params,
        execute: (zoneCtx) => this.#zone.execute(zoneCtx as unknown as ZoneContext),
      }
    )

    debug(
      'executing embedded zone "%s.%s" as "%s" (%s)',
      this.#zone.resource,
      this.#zone.name,
      embedId,
      this.#embedData !== undefined ? 'with embedData' : 'without embedData'
    )
    const response = (await executor.execute(childCtx)) as ZoneSuccessResponse
    const [zoneNode] = response.content

    return zoneNode
  }
}
