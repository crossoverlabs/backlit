/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { CalloutBlock as CalloutBlockNode } from '@usebacklit/protocol'
import { Callout } from '@usebacklit/design-system'

import type { BlockProps } from '../../types.ts'

/** Render a protocol callout block with the design system's `Callout`. */
export function CalloutBlock({ node }: BlockProps<CalloutBlockNode>): React.ReactElement {
  return <Callout title={node.title} description={node.description} tone={node.tone} />
}
