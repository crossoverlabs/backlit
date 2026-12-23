/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Context } from '@usebacklit/foundation'
import type { Block, EmbedNode } from '@usebacklit/protocol'

import type { TO_NODE } from '../symbols.ts'

/**
 * Contract implemented by every block builder, built-in or custom. Views,
 * zones and `ctx.success()` await `[TO_NODE](ctx)` to serialize each builder
 * into its protocol node.
 *
 * @example
 * ```ts
 * class NoteBuilder implements BlockBuilderContract<NoteBlock> {
 *   async [TO_NODE](_ctx: Context): Promise<NoteBlock> {
 *     return { kind: 'note', title: 'Paid' }
 *   }
 * }
 * ```
 */
export interface BlockBuilderContract<Node extends Block | EmbedNode = Block | EmbedNode> {
  /**
   * Build the protocol node for this block using the current request context.
   *
   * @param ctx - The request context for the view or zone being rendered
   */
  [TO_NODE](ctx: Context): Promise<Node>
}
