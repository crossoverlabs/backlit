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
 * Normalize stored text for the protocol. All built-in roles share one
 * `TextRemapper`.
 */
export class TextRemapper {
  /**
   * Normalize text for the Summary or Detail role. Report a defect if the
   * record lacks the field.
   *
   * @param value - The raw value of the field in the record
   * @param field - Field node
   * @param record - Full record to distinguish a missing key from a null value
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const title = new TextRemapper().remapForDisplay(record.title, node, record, report)
   * ```
   */
  remapForDisplay(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): string | null | undefined {
    /**
     * A missing key indicates incomplete data, even when the field allows null.
     */
    if (!Object.hasOwn(record, field.name)) {
      return report('the field is missing from the record')
    }

    return this.normalizeValue(value, report)
  }

  /**
   * Preserve strings and convert finite numbers and bigints to strings. Map
   * `null` and `undefined` to `null`. Report other values as defects.
   *
   * The Input role calls this method directly because a new form may have no
   * record.
   *
   * @param value - The raw value to read
   * @param report - Receives a defect if the remapper cannot normalize the value
   *
   * @example
   * ```ts
   * const title = new TextRemapper().normalizeValue(42, report)
   * ```
   */
  normalizeValue(value: unknown, report: ReportDefect): string | null | undefined {
    const isFiniteNumber = typeof value === 'number' && Number.isFinite(value)

    /**
     * Treat null and undefined as missing values.
     */
    if (value === null || value === undefined) {
      return null
    }

    /**
     * Return the value without conversion.
     */
    if (typeof value === 'string') {
      return value
    }

    /**
     * Convert finite numbers to text.
     */
    if (isFiniteNumber) {
      return String(value)
    }

    /**
     * Convert bigints directly to text to preserve every digit.
     */
    if (typeof value === 'bigint') {
      return String(value)
    }

    return report(`expected a string, got ${this.#renderValue(value)}`)
  }

  #renderValue(value: unknown): string {
    if (typeof value === 'number' || typeof value === 'symbol') {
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
}
