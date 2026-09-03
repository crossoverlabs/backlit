/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRole } from '@backlit/contract'

import type { Linkable } from '../../types.ts'
import type { LinkTarget } from '../link_target.ts'

/** Attaches navigation to one complete display value. */
export function completeFieldLink<Row>(
  link: LinkTarget<Linkable, Row> | undefined,
  row: Row,
  value: unknown,
  role: FieldRole | undefined
): unknown {
  if (link === undefined || role === 'input' || value === undefined || value === null) {
    return value
  }

  return { value, ...link.valueFor(row) }
}
