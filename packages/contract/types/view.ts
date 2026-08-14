/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneNode } from './zone.ts'
import type { Block } from './blocks/main.ts'

export type ViewNode = {
  kind: 'view'
  /**
   * The view's own address, carried whole: every addressable node describes
   * itself on the wire, symmetric with the zone. `args` is the values the
   * view was addressed with, in declared order ([[0094]], [[0098]]); a view
   * without params carries none.
   */
  resource: string
  name: string
  args?: string[]
  /**
   * The view's title and the description under it ([[0051]]) — both optional,
   * authored on the view, independent of the navigation label ([[0037]]); a
   * view that sets neither renders bare.
   */
  title?: string
  description?: string
  /**
   * The view is the root zone ([[0021]]): its content comes from its own
   * resolver, and it admits a zone anywhere a block may stand ([[0061]]).
   */
  slots: {
    content: (Block | ZoneNode)[]
  }
}
