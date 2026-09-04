/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { GroupNode } from '@backlit/contract'

import { BacklitNode } from '../node.tsx'

/**
 * Renders a group as equal tracks that use the width available to the group.
 * The group tries to keep its children on one row and wraps when a track would
 * become too narrow. It draws no surface of its own ([[0160]]).
 */
export function GroupBlock({ node }: { node: GroupNode }): React.ReactElement {
  return (
    <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(12rem,100%),1fr))]">
      {node.slots.content.map((block, index) => {
        // Group content is fixed per view and blocks carry no id, so the index
        // is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={block} />
      })}
    </div>
  )
}
