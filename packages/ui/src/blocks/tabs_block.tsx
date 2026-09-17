/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo, useState } from 'react'
import { Badge, Tabs, TabsList, TabsContent, TabsTrigger, cn } from '@backlit/shadcn-design-system'
import type { TabNode, TabsNode, Tone } from '@backlit/contract'

import { BacklitNode } from '../node.tsx'
import { useBacklit } from '../context.ts'

/**
 * Maps the meaning a count declares to the badge style that shows it, and to
 * the text colour when the count draws as text. A count declaring none reads
 * as plain standing.
 */
const TONE_VARIANT = {
  neutral: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
} as const satisfies Record<Tone, string>

const TONE_TEXT = {
  neutral: 'text-muted-foreground',
  info: 'text-info-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  danger: 'text-destructive-foreground',
} as const satisfies Record<Tone, string>

/**
 * Draws one tab's header: the icon, the title, and the count as muted text
 * or as a badge in its tone. The count is formatted in the client's locale.
 */
function TabHeader({
  tab,
  format,
}: {
  tab: TabNode
  format: Intl.NumberFormat
}): React.ReactElement {
  const { icons } = useBacklit()
  const Icon = tab.icon ? icons[tab.icon] : undefined
  const tone = tab.countTone ?? 'neutral'

  return (
    <>
      {Icon ? <Icon /> : null}
      {tab.title}
      {tab.count !== undefined ? (
        tab.countVariant === 'badge' ? (
          <Badge variant={TONE_VARIANT[tone]} data-slot="tab-count">
            {format.format(tab.count)}
          </Badge>
        ) : (
          <span className={cn('tabular-nums', TONE_TEXT[tone])} data-slot="tab-count">
            {format.format(tab.count)}
          </span>
        )
      ) : null}
    </>
  )
}

/**
 * Renders a `tabs` node ([[0174]]): a header of named tabs and the content
 * of the active one. The active tab is local state, from `initial` or the
 * first tab. Only the active panel's content is in the tree, so a zone in a
 * closed tab neither fetches nor renders until the tab opens.
 *
 * `full` stretches the tabs across the list and `condensed` hugs them;
 * `compact` draws smaller tabs under a line instead of pills. The look of
 * the header is decided here and never travels.
 */
export function TabsBlock({ node }: { node: TabsNode }): React.ReactElement {
  const { locale } = useBacklit()
  const [active, setActive] = useState(node.initial ?? node.slots.tabs[0]?.name)
  const format = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const compact = node.density === 'compact'
  const full = node.width === 'full'

  return (
    <Tabs
      value={active}
      onValueChange={(value) => setActive(String(value))}
      className="gap-4"
      data-slot="tabs-block"
    >
      <TabsList
        variant={compact ? 'line' : 'default'}
        className={cn(full ? 'w-full' : 'w-fit', compact && 'gap-x-2')}
      >
        {node.slots.tabs.map((tab) => (
          <TabsTrigger
            key={tab.name}
            value={tab.name}
            className={cn(!full && 'grow-0', compact && 'h-7 px-2 text-sm sm:h-7 sm:text-xs')}
          >
            <TabHeader tab={tab} format={format} />
          </TabsTrigger>
        ))}
      </TabsList>

      {node.slots.tabs.map((tab) => (
        <TabsContent key={tab.name} value={tab.name} className="flex flex-col gap-4">
          {tab.slots.content.map((block, index) => {
            // Content order is fixed per view and blocks carry no id, so the
            // index is a stable key here.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            return <BacklitNode key={index} node={block} />
          })}
        </TabsContent>
      ))}
    </Tabs>
  )
}
