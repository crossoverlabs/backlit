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
   *
   * @param value - The raw value of the field in the record
   * @param field - Field node
   * @param record - Full record to distinguish a missing key from a null value
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const isPaid = new BooleanRemapper().remapForDisplay(record.isPaid, node, record, report)
   * ```
   */
  remapForDisplay(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): boolean | null | undefined {
    /**
     * A missing key indicates incomplete data, even when the field allows null.
     */
    if (!Object.hasOwn(record, field.name)) {
      return report('the field is missing from the record')
    }

    return this.normalizeValue(value, report)
  }

  /**
   * Accept booleans, the numbers 1 and 0, and their string equivalents. Ignore
   * case and surrounding spaces in strings. Map `null` and `undefined` to
   * `null` and report other values as defects.
   *
   * The Input role calls this method directly because a new form may have no
   * record.
   *
   * @param value - The raw value to read
   * @param report - Receives a defect if the remapper cannot normalize the value
   *
   * @example
   * ```ts
   * const isPaid = new BooleanRemapper().normalizeValue('TRUE', report)
   * ```
   */
  normalizeValue(value: unknown, report: ReportDefect): boolean | null | undefined {
    /**
     * Treat null and undefined as missing values.
     */
    if (value === null || value === undefined) {
      return null
    }

    /**
     * Return the value without conversion.
     */
    if (typeof value === 'boolean') {
      return value
    }

    /**
     * Some databases store booleans as 1 and 0.
     */
    const isBinaryNumber = value === 0 || value === 1
    if (isBinaryNumber) {
      return value === 1
    }

    /**
     * Reject other types before parsing strings.
     */
    if (typeof value !== 'string') {
      return report(`expected a boolean, got ${this.#renderValue(value)}`)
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
    const normalized = value.trim().toLowerCase()
    const isTrueText = normalized === 'true' || normalized === '1'
    const isFalseText = normalized === 'false' || normalized === '0'

    /**
     * Accept "true" and "1".
     */
    if (isTrueText) {
      return true
    }

    /**
     * Accept "false" and "0".
     */
    if (isFalseText) {
      return false
    }

    return report(`expected a boolean, got ${JSON.stringify(value)}`)
  }
}
