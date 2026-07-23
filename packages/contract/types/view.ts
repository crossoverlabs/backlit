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
  slots: {
    content: TableNode[]
  }
}
