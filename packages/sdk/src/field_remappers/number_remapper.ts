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
 * Normalize stored numbers for the protocol. All built-in roles share one
 * `NumberRemapper`.
 */
export class NumberRemapper {
  /**
   * Normalize a number for the Summary or Detail role. Report a defect if the
   * record lacks the field.
   *
   * @param value - The raw value of the field in the record
   * @param field - Field node
   * @param record - Full record to distinguish a missing key from a null value
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const stock = new NumberRemapper().remapForDisplay(record.stock, node, record, report)
   * ```
   */
  remapForDisplay(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): number | null | undefined {
    /**
     * A missing key indicates incomplete data, even when the field allows null.
     */
    if (!Object.hasOwn(record, field.name)) {
      return report('the field is missing from the record')
    }

    return this.normalizeValue(value, report)
  }

  /**
   * Accept finite numbers, bigints within the safe integer range and nonempty
   * strings that parse to finite numbers. Map `null` and `undefined` to `null`.
   * Report unsupported values as defects.
   *
   * Integer strings must also be safe integers and retain their original
   * digits. For example, converting "000123" would lose its leading zeros.
   *
   * The Input role calls this method directly because a new form may have no
   * record.
   *
   * @param value - The raw value to read
   * @param report - Receives a defect if the remapper cannot normalize the value
   *
   * @example
   * ```ts
   * const stock = new NumberRemapper().normalizeValue('42', report)
   * ```
   */
  normalizeValue(value: unknown, report: ReportDefect): number | null | undefined {
    const isFiniteNumber = typeof value === 'number' && Number.isFinite(value)
    const isSafeBigint =
      typeof value === 'bigint' &&
      value >= BigInt(Number.MIN_SAFE_INTEGER) &&
      value <= BigInt(Number.MAX_SAFE_INTEGER)

    /**
     * Treat null and undefined as missing values.
     */
    if (value === null || value === undefined) {
      return null
    }

    /**
     * Return the value without conversion.
     */
    if (isFiniteNumber) {
      return value
    }

    /**
     * Only convert bigints within the safe integer range.
     */
    if (isSafeBigint) {
      return Number(value)
    }

    /**
     * Only strings can still be parsed at this point.
     */
    if (typeof value !== 'string') {
      return this.#reportNotNumber(value, report)
    }

    return this.#readText(value, report)
  }

  /**
   * Parse a finite number. For integer strings, also check that conversion
   * preserves the original text.
   */
  #readText(value: string, report: ReportDefect): number | undefined {
    const text = value.trim()
    const parsed = Number(text)
    const isIntegerText = /^-?\d+$/.test(text)
    const isOutsideSafeIntegerRange = isIntegerText && !Number.isSafeInteger(parsed)
    const hasChangedIntegerText = isIntegerText && String(parsed) !== text
    const isParsedNumber = text !== '' && Number.isFinite(parsed)

    /**
     * An integer string may be an identifier. Converting "000123" drops the
     * leading zeros. Converting "1234567890123456789" rounds the value.
     * Check the safe range separately because some unsafe integers, such as
     * 9007199254740992, convert back to the same text.
     */
    if (isOutsideSafeIntegerRange) {
      return report(
        `"${text}" is outside the safe integer range (±` +
          `${Number.MAX_SAFE_INTEGER}). Use fields.text for this value`
      )
    }

    /**
     * Reject integers that lose formatting, such as leading zeros.
     */
    if (hasChangedIntegerText) {
      return report(
        `converting "${text}" to a number changes it to ${parsed}. ` +
          'Use fields.text for this value'
      )
    }

    /**
     * Accept finite numbers, but reject blank strings.
     */
    if (isParsedNumber) {
      return parsed
    }

    return this.#reportNotNumber(value, report)
  }

  /**
   * Report an invalid value. Use its string representation for numbers and
   * bigints, and JSON for other values.
   */
  #reportNotNumber(value: unknown, report: ReportDefect): undefined {
    return report(`expected a number, got ${this.#renderValue(value)}`)
  }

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
}
