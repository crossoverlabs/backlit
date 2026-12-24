/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { EmbedNode } from '@usebacklit/protocol'

import type { BlockProps } from '../../types.ts'
import { Zone } from '../view/zone.tsx'

/** Render a protocol embed block through `Zone`. */
export function Embed({ node }: BlockProps<EmbedNode>): React.ReactElement {
  return <Zone key={node.id} node={node.zone} />
}
