/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReportDefect } from '../types.ts'

/**
 * Reads a raw value as the URL of an image, or reports why it is not one
 * ([[0202]]).
 *
 * A string is the URL. An object is read for its shape: a media library gives
 * an image as an object with a `url` or a `src`, and that member is the URL.
 * `null` and `undefined` are `null`. A report gives `undefined`, the same
 * value a remapper returns for a defect.
 */
export function readImageUrl(value: unknown, report: ReportDefect): string | null | undefined {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === 'string') {
    return value
  }

  if (typeof value === 'object') {
    const source = value as Record<string, unknown>
    const url = typeof source.url === 'string' ? source.url : source.src

    if (typeof url === 'string') {
      return url
    }
  }

  report(`expected an image URL, got ${typeof value}`)
  return undefined
}
