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
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@backlit/shadcn-design-system'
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
  danger: 'destructive',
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
 * The content keeps the card's own inset and sets the space between the blocks
 * it holds, which is how the dashboard story composes a card. A block inside
 * adds no inset of its own, so every block in a panel lines up on one edge.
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
    <Card>
      {node.title !== undefined ||
      node.badge !== undefined ||
      node.actions !== undefined ||
      node.slots.filters !== undefined ? (
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {TitleIcon ? <TitleIcon className="size-4 text-muted-foreground" /> : null}
            {node.title}
            {node.badge !== undefined ? (
              <Badge variant={node.badgeTone ? TONE_VARIANT[node.badgeTone] : 'secondary'}>
                {node.badge}
              </Badge>
            ) : null}
          </CardTitle>
          {node.description !== undefined ? (
            <CardDescription>{node.description}</CardDescription>
          ) : null}
          {node.actions !== undefined || node.slots.filters !== undefined ? (
            <CardAction className="flex items-center gap-2">
              {node.actions !== undefined ? <BlockActions actions={node.actions} /> : null}
              {node.slots.filters !== undefined ? <BacklitNode node={node.slots.filters} /> : null}
            </CardAction>
          ) : null}
        </CardHeader>
      ) : null}
      <CardContent className="flex flex-col gap-4">
        {node.slots.content.map((block, index) => {
          // Content order is fixed per view and blocks carry no id, so the
          // index is a stable key here.
          // eslint-disable-next-line @eslint-react/no-array-index-key
          return <BacklitNode key={index} node={block} />
        })}
      </CardContent>
      {node.footnote !== undefined ? (
        <CardFooter className="flex items-center gap-2 text-muted-foreground text-sm">
          {FootnoteIcon ? <FootnoteIcon className="size-4 shrink-0" /> : null}
          {node.footnote}
        </CardFooter>
      ) : null}
    </Card>
  )
}
