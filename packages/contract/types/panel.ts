/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from './tone.ts'
import type { Block } from './blocks.ts'
import type { ZoneNode } from './zone.ts'

/**
 * One bounded thing on a page — an order's totals, a customer's contact
 * details, a list of settings. It is the unit a reader takes in as a whole and
 * that later carries affordances of its own, which is what makes it worth
 * naming; the surface drawn around it is how that boundedness is shown.
 *
 * It is the only node that draws a surface. Everything inside one is drawn bare,
 * so content is never boxed twice, and a block that wants a surface is put in a
 * panel rather than growing one.
 *
 * A section organises a page; a panel bounds a thing on it. That is the whole
 * difference, and it is why only a section splits into regions.
 */
export type PanelNode = {
  kind: 'panel'
  /**
   * What names the panel and says how to read it. A panel bounding something
   * already obvious goes without one entirely.
   *
   * Everything else nests under the title rather than sitting beside it, so a
   * badge with nothing to qualify, or an icon with nothing to sit against,
   * cannot be written at all.
   */
  header?: {
    title: string
    /** A quieter line under the title. */
    description?: string
    /** An icon token resolved by the client's registry, never a glyph. */
    icon?: string
    /**
     * A short standing to read the panel by — draft, beta, overdue. The tone is
     * a meaning and the theme picks the colour.
     */
    badge?: {
      label: string
      tone?: Tone
    }
  }
  /**
   * A closing line under everything the panel holds — what a figure excludes,
   * where a setting takes effect, what to read next.
   *
   * It nests for the same reason the header does: an icon with nothing to say is
   * not a footer.
   */
  footer?: {
    text: string
    /** An icon token resolved by the client's registry, never a glyph. */
    icon?: string
  }
  slots: {
    /** Anything a page can hold, drawn in the order it was given. */
    content: (Block | ZoneNode)[]
  }
}
