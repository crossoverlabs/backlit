/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { useZone } from '../hooks.ts'
import { BacklitNode } from '../node.tsx'
import type { ZoneNode } from '@backlit/contract'

/**
 * Renders a protocol `zone` node: a boundary, so it draws nothing of its own and
 * renders what its callback produced. A zone is not chrome — naming a region is
 * a section's job ([[0057]]) — and it carries no layout, so it adds no wrapper
 * that would change how its content sits in the enclosing slot.
 *
 * This is the one component in the block tier that fetches, and deliberately so:
 * the zone is the unit of refresh ([[0021]], [[0045]]). It reads its content
 * through the cache, seeded by the node the whole-view response already carried,
 * so the request only happens when the zone is refreshed. Everything it renders
 * below stays a pure function of its node.
 */
export function ZoneBlock({ node }: { node: ZoneNode }): React.ReactElement {
  const zone = useZone(node)

  return (
    <>
      {zone.slots.content.map((child, index) => {
        // A zone's content is fixed per response and blocks carry no id, so the
        // index is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={child} />
      })}
    </>
  )
}
