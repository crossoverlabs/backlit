/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '@usebacklit/protocol'

import type { ReportDefect } from '../types/main.ts'

/**
 * Normalize stored boolean values for the protocol. All built-in roles share
 * one `BooleanRemapper`.
 */
export class BooleanRemapper {
  /**
   * Normalize a boolean for the Summary or Detail role. Report a defect if the
   * record lacks the field.
   */
  remapForDisplay(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): boolean | null | undefined {
    /**
     * A missing key indicates incomplete data, even when the field allows null.
     * Use `in` so class instances and ORM models with prototype getters work.
     */
    if (!(field.name in record)) {
      report('the field is missing from the record')
      return undefined
    }

    return this.normalizeValue(value, report)
  }

  /**
   * Accept booleans, the numbers 1 and 0, and their string equivalents. Ignore
   * case and surrounding spaces in strings. Map `null` and `undefined` to
   * `null` and report other values as defects.
   */
  normalizeValue(value: unknown, report: ReportDefect): boolean | null | undefined {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'boolean') {
      return value
    }

    if (value === 0 || value === 1) {
      return value === 1
    }

    if (typeof value !== 'string') {
      report(`expected a boolean, got ${this.#renderValue(value)}`)
      return undefined
    }

    return this.#readText(value, report)
  }

  /**
   * Render an invalid value for defect messages without throwing on bigints,
   * symbols or circular objects.
   */
  #renderValue(value: unknown): string {
    if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'symbol') {
      return String(value)
    }

    try {
      return JSON.stringify(value) ?? String(value)
    } catch (error) {
      if (error instanceof TypeError) {
        return String(value)
      }
      throw error
    }
  }

  /**
   * Trim whitespace and ignore case. Accept only "true", "false", "1" and "0".
   */
  #readText(value: string, report: ReportDefect): boolean | undefined {
    switch (value.trim().toLowerCase()) {
      case 'true':
      case '1':
        return true
      case 'false':
      case '0':
        return false
      default:
        report(`expected a boolean, got ${JSON.stringify(value)}`)
        return undefined
    }
  }
}
