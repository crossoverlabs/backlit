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
 * Renders a protocol `section` node ([[0057]]): a titled band of a view. A
 * section is chrome, so it has no model and no cell — it draws its header and
 * dispatches each child back through `BacklitNode`, which is why it is the whole
 * block rather than an assembly of parts ([[0030]]).
 *
 * Arrangement is document order and nothing else. A set that should be laid out
 * together says so by being a group, not by sitting next to its neighbours
 * ([[0054]]), so this component never looks at what its children are.
 *
 * Collapsing, anchoring and any other interaction affordance would be added here
 * and stay here — none of it reaches the wire ([[0059]]).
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
