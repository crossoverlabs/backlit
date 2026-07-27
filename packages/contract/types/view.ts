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

export type ViewNode = {
  kind: 'view'
  id: string
  /**
   * The view's own header — the page's title and a line of description ([[0051]]).
   * Both are optional and authored on the view, independent of the navigation
   * label ([[0037]]); a view that sets neither renders without header chrome.
   */
  title?: string
  description?: string
  /**
   * The view is the root zone ([[0021]]), so its slot is produced. It admits a
   * boundary anywhere a block may stand ([[0061]]).
   */
  slots: {
    content: (Block | ZoneNode)[]
  }
}
