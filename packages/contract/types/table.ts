/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from './fields.ts'

export type TableNode = {
  kind: 'table'
  meta: {
    title?: string
    columns: Field[]
  }
  data: Record<string, unknown>[]
}
