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
 * Reads a raw value as JSON text, or reports why it cannot be ([[0201]]).
 *
 * The store gives a JSON column in one of two shapes: an object, as Postgres
 * `jsonb` and Prisma `Json` give it, or the JSON text in a string column, as
 * MySQL and SQLite give it. A string passes as it is and is never parsed here:
 * the renderer parses it to draw it. Every other value is stringified, with
 * the indent the caller asks for. `null` and `undefined` are `null`.
 *
 * A value that `JSON.stringify` cannot write, a function or a circular object,
 * is a defect. A report gives `undefined`, the same value a remapper returns
 * for a defect.
 */
export function readJsonText(
  value: unknown,
  report: ReportDefect,
  indent?: number
): string | null | undefined {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === 'string') {
    return value
  }

  if (typeof value === 'number' && !Number.isFinite(value)) {
    report('expected a finite number')
    return undefined
  }

  if (typeof value === 'function' || typeof value === 'symbol') {
    report(`expected a JSON value, got ${typeof value}`)
    return undefined
  }

  try {
    return JSON.stringify(value, null, indent)
  } catch (error) {
    report(`expected a value JSON can write: ${(error as Error).message}`)
    return undefined
  }
}
