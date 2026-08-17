/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import {
  Badge,
  Card,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameFooter,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from '@backlit/design-system'
import type { PanelNode, Tone } from '@backlit/contract'

import { BacklitNode } from '../node.tsx'
import { useBacklit } from '../context.ts'
import { BlockActions } from './block_actions.tsx'

/**
 * Maps the meaning a panel's badge declares to the badge style that shows it. A
 * badge declaring none reads as plain standing rather than good or bad news.
 */
const TONE_VARIANT = {
  neutral: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'error',
} as const satisfies Record<Tone, string>

/**
 * Renders a `panel` node: one bounded thing on a page, drawn as a matted frame
 * with everything it holds sitting together inside — a panel is one thing, so
 * its contents read as one thing. Two boxes side by side are two panels.
 *
 * The node's metadata is flat ([[0095]]) and where each value sits is decided
 * here: the title, its badge and the description above the content, the
 * footnote below it. A panel that carries none draws no header at all rather
 * than an empty one, which is how a panel bounding something already obvious
 * reads.
 *
 * It sets no padding of its own. Each block inside decides what it needs, which
 * is what lets a table run edge to edge in a panel while a list of values sits
 * inset.
 *
 * Icons are named by the server and looked up in the icon registry; a name that
 * is not there draws no icon instead of failing. A badge's tone is a meaning, so
 * the theme decides what colour it comes out.
 */
export function PanelBlock({ node }: { node: PanelNode }): React.ReactElement {
  const { icons } = useBacklit()
  const TitleIcon = node.titleIcon ? icons[node.titleIcon] : undefined
  const FootnoteIcon = node.footnoteIcon ? icons[node.footnoteIcon] : undefined

  return (
    <CardFrame>
      {node.title !== undefined ||
      node.badge !== undefined ||
      node.actions !== undefined ||
      node.slots.filters !== undefined ? (
        <CardFrameHeader>
          <CardFrameTitle className="flex items-center gap-2">
            {TitleIcon ? <TitleIcon className="size-4 text-muted-foreground" /> : null}
            {node.title}
            {node.badge !== undefined ? (
              <Badge variant={node.badgeTone ? TONE_VARIANT[node.badgeTone] : 'secondary'}>
                {node.badge}
              </Badge>
            ) : null}
          </CardFrameTitle>
          {node.description !== undefined ? (
            <CardFrameDescription>{node.description}</CardFrameDescription>
          ) : null}
          {node.actions !== undefined || node.slots.filters !== undefined ? (
            <CardFrameAction className="flex items-center gap-2">
              {node.actions !== undefined ? <BlockActions actions={node.actions} /> : null}
              {node.slots.filters !== undefined ? <BacklitNode node={node.slots.filters} /> : null}
            </CardFrameAction>
          ) : null}
        </CardFrameHeader>
      ) : null}
      <Card>
        <CardPanel className="flex flex-col p-0">
          {node.slots.content.map((block, index) => {
            // Content order is fixed per view and blocks carry no id, so the
            // index is a stable key here.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            return <BacklitNode key={index} node={block} />
          })}
        </CardPanel>
      </Card>
      {node.footnote !== undefined ? (
        <CardFrameFooter className="flex items-center gap-2 text-muted-foreground text-sm">
          {FootnoteIcon ? <FootnoteIcon className="size-4 shrink-0" /> : null}
          {node.footnote}
        </CardFrameFooter>
      ) : null}
    </CardFrame>
  )
}
