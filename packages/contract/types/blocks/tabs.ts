/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../tone.ts'
import type { ZoneNode } from '../zone.ts'
import type { Block } from './main.ts'

/**
 * One tab of a tabs block ([[0174]]). It is not a block: it has no `kind`,
 * sits only in a tabs block, and nothing renders it through `BacklitNode`.
 * Its content slot is a section's: any block, and a zone.
 */
export type TabNode = {
  /** The stable name the block opens the tab by. Unique within the block. */
  name: string
  title: string
  /** An icon name resolved by the client's registry ([[0052]]), never a glyph. */
  icon?: string
  /** A count beside the title, formatted in the client's locale. */
  count?: number
  /** The meaning of the count; the theme picks the colour ([[0053]]). */
  countTone?: Tone
  /** `badge` draws the count as a pill. Absent, it draws as muted text. */
  countVariant?: 'badge'
  slots: {
    content: (Block | ZoneNode)[]
  }
}

/**
 * A container of named tabs, each holding any block ([[0174]]). Tabs switch
 * between different content; a filtered view of one list is the segments
 * block ([[0168]]). The active tab is the renderer's local state, starting
 * from `initial` or the first tab. It does not enter the URL, and a tab
 * change fetches nothing: every tab's content arrives with the view.
 *
 * `width` and `density` are presentation, not a screen named in the protocol
 * ([[0025]]). The look of the header is not on the wire.
 */
export type TabsNode = {
  kind: 'tabs'
  /** The tab that opens first. Absent means the first one. */
  initial?: string
  /** `full` stretches the tabs across the list; `condensed` hugs their content. */
  width?: 'full' | 'condensed'
  /** Smaller tabs, for a header that must not dominate. */
  density?: 'compact'
  slots: {
    tabs: TabNode[]
  }
}
