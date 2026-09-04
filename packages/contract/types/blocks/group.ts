/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneNode } from '../zone.ts'
import type { Block } from './main.ts'

/**
 * A set of blocks that belong together. A group carries no title, chrome, or
 * layout settings. It only states that its children form one set; each renderer
 * decides how that set uses the width available to it.
 *
 * A group can contain another group. This is how an author describes a set
 * inside a set without adding columns or spans to the protocol ([[0160]]).
 */
export type GroupNode = {
  kind: 'group'
  slots: {
    /** The blocks in the set, in document order. */
    content: (Block | ZoneNode)[]
  }
}
