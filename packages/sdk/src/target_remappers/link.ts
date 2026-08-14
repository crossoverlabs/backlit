/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LinkTarget } from '@backlit/contract'

import type { ReportDefect } from '../types.ts'

/**
 * Projects the record keys a link needs to build its address.
 *
 * A missing key makes the complete target unusable. An empty value is kept:
 * the renderer decides that an incomplete address must draw as plain content.
 */
export function remapLinkTarget(
  target: LinkTarget,
  record: Record<string, unknown>,
  report: ReportDefect
): Record<string, unknown> | undefined {
  const remapped: Record<string, unknown> = {}

  for (const key of target.argsKeys) {
    if (!Object.hasOwn(record, key)) {
      return report(`link target record is missing "${key}"`)
    }

    remapped[key] = record[key]
  }

  return remapped
}
