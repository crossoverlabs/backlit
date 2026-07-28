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
 * Renders a `zone` node: the part of a page that can reload on its own.
 *
 * It draws nothing itself and adds no wrapper element, so its content sits
 * exactly where the zone does. Giving a region a heading is a section's job, not
 * a zone's.
 *
 * This is the only node component that fetches, which is the point of a zone:
 * refreshing one reloads just this part of the page. Its content comes from the
 * cache, already filled in by the response that delivered the whole view, so no
 * request is made until it is refreshed. Everything below it renders purely from
 * the node it returns.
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
