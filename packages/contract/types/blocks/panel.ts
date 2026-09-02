/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../tone.ts'
import type { Conditioned } from '../conditions.ts'
import type { ZoneNode } from '../zone.ts'
import type { LinkTarget } from '../targets.ts'
import type { FiltersNode } from '../filters/main.ts'
import type { Block } from './main.ts'

/**
 * One bounded thing on a page — an order's totals, a customer's contact
 * details, a list of settings. It is the unit a reader takes in as a whole and
 * that later carries affordances of its own, which is what makes it worth
 * naming. How the boundary is drawn is the renderer's concern; a block that
 * wants one is put in a panel rather than growing its own.
 *
 * A section organises a page; a panel bounds a thing on it. That is the whole
 * difference, and it is why only a section splits into regions.
 *
 * The panel's metadata is flat ([[0095]]): each value stands alone with an
 * optional companion icon, and where they sit is the renderer's decision. A
 * panel bounding something already obvious carries none of it.
 */
export type PanelNode = Conditioned & {
  kind: 'panel'
  /** What names the panel. */
  title?: string
  /** An icon name resolved by the client's registry, never a glyph. */
  titleIcon?: string
  /** A quieter line under the title. */
  description?: string
  /** An icon name beside the description. */
  descriptionIcon?: string
  /**
   * A short qualifier to read the panel by — draft, beta, overdue. The tone is
   * a meaning and the theme picks the colour.
   */
  badge?: string
  badgeTone?: Tone
  /** An icon name inside the badge. */
  badgeIcon?: string
  /**
   * A closing line under everything the panel holds — what a figure excludes,
   * where a setting takes effect, what to read next.
   */
  footnote?: string
  /** An icon name beside the footnote. */
  footnoteIcon?: string
  /**
   * The panel's action bar, in the order the entries render. A panel has no
   * records, so each entry is one complete target — the address with its
   * members resolved ([[0128]]) — and each carries text or an icon to show.
   */
  actions?: LinkTarget[]
  slots: {
    /** Anything a page can hold, drawn in the order it was given. */
    content: (Block | ZoneNode)[]
    /**
     * The bar of filter controls the panel shows for its enclosing zone. This
     * slot and its counterpart on the section are the only places a
     * `FiltersNode` can sit.
     */
    filters?: FiltersNode
  }
}
