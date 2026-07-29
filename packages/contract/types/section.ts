/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block } from './blocks.ts'
import type { ZoneNode } from './zone.ts'

/**
 * A band of a page. It draws no surface of its own — it gives the run of
 * content inside it vertical rhythm, and a heading when one is worth having.
 *
 * A section holding a section is how a band is subdivided, and the inner one is
 * simply a smaller band with a quieter heading.
 *
 * Collapsing it, linking to its heading and revealing things on hover are all
 * decided by whatever draws it and never travel; a section only becomes a
 * refresh boundary by owning state that changes what is fetched, which it never
 * does on its own.
 */
export type SectionNode = {
  kind: 'section'
  /**
   * Heading for the band. A band that reads as one without being named — the
   * figures across the top of a record page — goes without.
   */
  title?: string
  description?: string
  slots: {
    /** The band itself, drawn in the order it was given. */
    content: (Block | ZoneNode)[]
    /**
     * What belongs beside the band rather than in it — a record's identity and
     * standing while its activity runs alongside.
     *
     * The two are regions rather than places: one surface sets them side by
     * side, another stacks them, and a reader with no screen at all takes the
     * band first and this second. A band with nothing here is simply the full
     * width, which is most of them.
     */
    aside?: (Block | ZoneNode)[]
  }
}
