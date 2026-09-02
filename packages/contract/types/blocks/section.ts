/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneNode } from '../zone.ts'
import type { LinkTarget } from '../targets.ts'
import type { FiltersNode } from '../filters/main.ts'
import type { Conditioned } from '../conditions.ts'
import type { Block } from './main.ts'

/**
 * A horizontal region of a page. How it is drawn is the renderer's concern — it
 * gives the content inside it vertical rhythm, and a title when one is worth
 * having.
 *
 * A section holding a section is how a region is subdivided, and the inner one
 * is simply a smaller section with a quieter title.
 *
 * Collapsing it, linking to its title and revealing things on hover are all
 * decided by whatever draws it and never travel; a section only becomes a
 * refresh boundary by owning state that changes what is fetched, which it never
 * does on its own.
 */
export type SectionNode = Conditioned & {
  kind: 'section'
  /**
   * The section's title. A section that reads as one without being named — the
   * figures across the top of a page — goes without.
   */
  title?: string
  description?: string
  /**
   * The section's action bar, in the order the entries render. A section has
   * no records, so each entry is one complete target — the address with its
   * members resolved ([[0128]]) — and each carries text or an icon to show.
   */
  actions?: LinkTarget[]
  slots: {
    /** The section's content, drawn in the order it was given. */
    content: (Block | ZoneNode)[]
    /**
     * What belongs beside the content rather than in it — a record's identity
     * and badge while its activity runs alongside.
     *
     * The two are regions rather than places: one renderer sets them side by
     * side, another stacks them, and a reader with no screen at all takes the
     * content first and this second. A section with nothing here is simply the
     * full width, which is most of them.
     */
    aside?: (Block | ZoneNode)[]
    /**
     * The bar of filter controls the section shows for its enclosing zone.
     * This slot and its counterpart on the panel are the only places a
     * `FiltersNode` can sit.
     */
    filters?: FiltersNode
  }
}
