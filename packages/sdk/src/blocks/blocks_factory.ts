/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import { CalloutBuilder } from '../callout/callout_builder.ts'
import type { ZoneDefinition } from '../resources/zone_definition.ts'
import { ZoneEmbedBuilder } from '../resources/zone_embed_builder.ts'
import type { CalloutOptions, EmbedArgs } from '../types/main.ts'

/**
 * The factory behind `blocks`. Register a custom block builder with a macro
 * such as `BlocksFactory.macro('note', ...)` and declare its type with
 * `declare module '@usebacklit/sdk'`. Each builder must satisfy
 * `BlockBuilderContract`.
 */
export class BlocksFactory extends Macroable {
  /**
   * Define a callout block that highlights a short message on a page.
   *
   * @param title - Heading shown in the callout
   * @param options - Optional description and semantic tone
   *
   * @example
   * ```ts
   * const warning = blocks.callout('Payment overdue', {
   *   description: 'Send a reminder to the customer.',
   *   tone: 'warning',
   * })
   * ```
   */
  callout(title: string, options?: CalloutOptions): CalloutBuilder {
    return new CalloutBuilder(title, options)
  }

  /**
   * Embed a zone inside a view or another zone. The embedded zone runs with a
   * child context derived via `ctx.child(...)` and optional preloaded
   * `embedData`.
   *
   * @param zone - The zone definition to embed
   * @param rest - Zone arguments in parameter order and optional preloaded data
   *
   * @example
   * ```ts
   * const content = [
   *   blocks.callout('Invoice #42'),
   *   blocks.embed(payments, ['42'], invoice),
   * ]
   * ```
   */
  embed<Params extends readonly string[], EmbedData = undefined>(
    /* oxlint-disable-next-line typescript/no-explicit-any -- embed ignores State and ZoneDefinition is invariant in State */
    zone: ZoneDefinition<Params, EmbedData, any>,
    ...rest: EmbedArgs<Params, EmbedData>
  ): ZoneEmbedBuilder {
    return new ZoneEmbedBuilder(zone, ...rest)
  }
}

/**
 * Built-in block builders and any custom builders registered on
 * `BlocksFactory`.
 */
export const blocks = new BlocksFactory()
