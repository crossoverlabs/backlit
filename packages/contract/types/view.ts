/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TableNode } from './table.ts'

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
  slots: {
    content: TableNode[]
  }
}
