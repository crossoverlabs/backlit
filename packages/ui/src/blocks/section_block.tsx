/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { BacklitNode } from '../node.tsx'
import type { SectionNode } from '@backlit/contract'

/**
 * Renders a `section` node: a titled band of a page with content under it.
 *
 * It draws a heading and renders each child through `BacklitNode`. It holds no
 * data of its own, which is why it is one component rather than the separate
 * model and cell parts a data-driven node is split into.
 *
 * Children are laid out in the order they arrived and nothing else. A set of
 * things that belongs together says so by being a node that groups them, not by
 * being adjacent, so this never inspects what its children are.
 *
 * Anything interactive added here — collapsing, linking to a heading — would
 * stay here. None of it is sent to or from the server.
 */
export function SectionBlock({ node }: { node: SectionNode }): React.ReactElement {
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 className="font-heading font-semibold text-foreground text-lg tracking-tight">
          {node.title}
        </h2>
        {node.description ? (
          <p className="text-muted-foreground text-sm">{node.description}</p>
        ) : null}
      </header>
      {node.slots.content.map((block, index) => {
        // Content order is fixed per view and blocks carry no id, so the index
        // is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={block} />
      })}
    </section>
  )
}
