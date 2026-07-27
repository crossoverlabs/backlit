/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block } from './blocks.ts'

/**
 * A named region of a view ([[0057]]). A section is chrome: it names and
 * delimits a band of content and constrains nothing about what goes in it, so
 * its slot takes blocks of any kind, rendered in document order.
 *
 * `title` is required because chrome is the only reason the node exists — an
 * untitled section is a wrapper that says nothing, and an unnamed run of blocks
 * is what the enclosing slot already is. A section may hold a section, which is
 * how subsections are written.
 *
 * It is not a host: collapse, anchors and hover are the renderer's and never
 * reach the wire, and a section becomes a zone only by owning state that changes
 * what is fetched ([[0059]]).
 */
export type SectionNode = {
  kind: 'section'
  title: string
  description?: string
  slots: {
    content: Block[]
  }
}
