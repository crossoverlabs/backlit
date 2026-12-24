/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BlockRegistry } from '../../types.ts'
import { CalloutBlock } from './callout_block.tsx'
import { Embed } from './embed.tsx'

/** Built-in block components by node kind. */
export const builtinBlocks = {
  callout: CalloutBlock,
  embed: Embed,
} satisfies BlockRegistry
