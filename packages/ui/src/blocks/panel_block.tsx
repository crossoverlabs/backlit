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
  CardFrameDescription,
  CardFrameFooter,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from '@backlit/design-system'
import type { PanelNode, Tone } from '@backlit/contract'

import { BacklitNode } from '../node.tsx'
import { useBacklit } from '../context.ts'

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
 * Renders a `panel` node: one bounded thing on a page, drawn on its own
 * surface.
 *
 * This is the only block that draws one. It is a matted frame carrying the
 * heading, with everything it holds sitting together on one inner surface — a
 * panel is one thing, so its contents read as one thing. Two boxes side by side
 * are two panels.
 *
 * It sets no padding of its own. Each block inside decides what it needs, which
 * is what lets a table run edge to edge in a panel while a list of values sits
 * inset.
 *
 * A panel with no heading draws no header at all rather than an empty one, which
 * is how a panel bounding something already obvious reads. The same goes for its
 * closing line.
 *
 * Icons are named by the server and looked up in the icon registry; a name that
 * is not there draws no icon instead of failing. A badge's tone is a meaning, so
 * the theme decides what colour it comes out.
 */
export function PanelBlock({ node }: { node: PanelNode }): React.ReactElement {
  const { icons } = useBacklit()
  const HeaderIcon = node.header?.icon ? icons[node.header.icon] : undefined
  const FooterIcon = node.footer?.icon ? icons[node.footer.icon] : undefined
  const badge = node.header?.badge

  return (
    <CardFrame>
      {node.header ? (
        <CardFrameHeader>
          <CardFrameTitle className="flex items-center gap-2">
            {HeaderIcon ? <HeaderIcon className="size-4 text-muted-foreground" /> : null}
            {node.header.title}
            {badge ? (
              <Badge variant={badge.tone ? TONE_VARIANT[badge.tone] : 'secondary'}>
                {badge.label}
              </Badge>
            ) : null}
          </CardFrameTitle>
          {node.header.description ? (
            <CardFrameDescription>{node.header.description}</CardFrameDescription>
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
      {node.footer ? (
        <CardFrameFooter className="flex items-center gap-2 text-muted-foreground text-sm">
          {FooterIcon ? <FooterIcon className="size-4 shrink-0" /> : null}
          {node.footer.text}
        </CardFrameFooter>
      ) : null}
    </CardFrame>
  )
}
