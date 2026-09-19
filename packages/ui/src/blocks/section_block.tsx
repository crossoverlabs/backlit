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
import { BlockActions } from './block_actions.tsx'

/**
 * Renders a `section` node: a band of a page, with a heading when it has one.
 *
 * It draws no surface — what it gives the run of content inside it is vertical
 * rhythm. A band that reads as one without being named draws no header at all
 * rather than an empty one.
 *
 * It renders each child through `BacklitNode`. It holds no
 * data of its own, which is why it is one component rather than the separate
 * model and cell parts a data-driven node is split into.
 *
 * A band with something beside it is set out in two columns here, the aside
 * narrower than the band and sticking as the band scrolls past it. That is this
 * surface's answer to two regions; a narrow screen stacks them instead, and the
 * payload says nothing either way.
 *
 * Children are laid out in the order they arrived and nothing else. A set of
 * things that belongs together says so by being a node that groups them, not by
 * being adjacent, so this never inspects what its children are.
 *
 * Anything interactive added here — collapsing, linking to a heading — would
 * stay here. None of it is sent to or from the server.
 */
export function SectionBlock({ node }: { node: SectionNode }): React.ReactElement {
  const aside = node.slots.aside ?? []

  return (
    // The section is its own size container, so the aside split answers to
    // the width the section actually has — a drawer, a dialog, a narrow
    // column — rather than to the viewport.
    <section className="bl-section @container flex flex-col gap-4">
      {node.title ||
      node.description ||
      node.actions !== undefined ||
      node.slots.filters !== undefined ? (
        <header className="bl-section-header flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          {node.title || node.description ? (
            <div className="flex flex-col gap-1">
              {node.title ? (
                <h2 className="bl-section-title font-heading font-semibold text-foreground text-lg tracking-tight">
                  {node.title}
                </h2>
              ) : null}
              {node.description ? (
                <p className="bl-section-description text-muted-foreground text-sm">
                  {node.description}
                </p>
              ) : null}
            </div>
          ) : null}
          {node.actions !== undefined || node.slots.filters !== undefined ? (
            // `ms-auto` so the actions sit at the end even when the section
            // names nothing: without a title they are the only child, and
            // `justify-between` alone would leave them at the start.
            <div className="ms-auto flex items-center gap-2">
              {node.actions !== undefined ? <BlockActions actions={node.actions} /> : null}
              {node.slots.filters !== undefined ? <BacklitNode node={node.slots.filters} /> : null}
            </div>
          ) : null}
        </header>
      ) : null}

      <div
        className={
          aside.length
            ? 'grid items-start gap-4 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'
            : 'flex flex-col gap-4'
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          {node.slots.content.map((block, index) => {
            // Content order is fixed per view and blocks carry no id, so the
            // index is a stable key here.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            return <BacklitNode key={index} node={block} />
          })}
        </div>

        {aside.length ? (
          <div className="flex min-w-0 flex-col gap-4 @3xl:sticky @3xl:top-4">
            {aside.map((block, index) => {
              // eslint-disable-next-line @eslint-react/no-array-index-key
              return <BacklitNode key={index} node={block} />
            })}
          </div>
        ) : null}
      </div>
    </section>
  )
}
