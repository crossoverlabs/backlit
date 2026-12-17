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
 * Converts the stored value of a number field into the number of the
 * protocol. `builtinRemappers` holds one instance for each role.
 */
export class NumberRemapper {
  /**
   * Converts a number for a role that shows the value: `summary` and
   * `detail`. A key missing from the record is a defect.
   *
   * @param value - The raw value of the field in the record
   * @param field - The node of the field
   * @param record - The whole record, to tell a missing key from a `null`
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const stock = new NumberRemapper().remapShown(record.stock, node, record, report)
   * ```
   */
  remapShown(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): number | null | undefined {
    /**
     * A key missing from the record is a defect of the data
     */
    if (!Object.hasOwn(record, field.name)) {
      return report('the field is missing from the record')
    }

    return this.read(value, report)
  }

  /**
   * Reads a raw value as a number: a finite number stays, a bigint in the safe
   * integer range becomes a number, a string that parses to a finite number
   * becomes that number, and `null` or `undefined` becomes `null`. A string
   * of digits that a number cannot hold exactly is a defect: one that does not
   * read back as the same text, such as "000123", or one above the safe
   * integer range. Each other value is a defect. The `input` role uses it
   * alone, because a new form has no record.
   *
   * @param value - The raw value to read
   * @param report - Receives the defect when the value is not a number
   *
   * @example
   * ```ts
   * const stock = new NumberRemapper().read('42', report)
   * ```
   */
  read(value: unknown, report: ReportDefect): number | null | undefined {
    const isFiniteNumber = typeof value === 'number' && Number.isFinite(value)
    const isSafeBigint =
      typeof value === 'bigint' &&
      value >= BigInt(Number.MIN_SAFE_INTEGER) &&
      value <= BigInt(Number.MAX_SAFE_INTEGER)

    /**
     * A missing value has no number
     */
    if (value === null || value === undefined) {
      return null
    }

    /**
     * A finite number stays as it is
     */
    if (isFiniteNumber) {
      return value
    }

    /**
     * A bigint that a number holds exactly becomes that number
     */
    if (isSafeBigint) {
      return Number(value)
    }

    /**
     * Each other value that is not a string is a defect
     */
    if (typeof value !== 'string') {
      return this.#reportNotNumber(value, report)
    }

    return this.#readText(value, report)
  }

  /**
   * Reads a string as a number. A string of digits that a number cannot
   * hold exactly is a defect. A string that parses to no finite number is a
   * defect.
   */
  #readText(value: string, report: ReportDefect): number | undefined {
    const text = value.trim()
    const parsed = Number(text)
    const isDigits = /^-?\d+$/.test(text)
    const isAboveSafeRange = isDigits && !Number.isSafeInteger(parsed)
    const hasLostDigits = isDigits && String(parsed) !== text
    const isParsedNumber = text !== '' && Number.isFinite(parsed)

    /**
     * A string of digits can be an identifier from a text column or an
     * `int8` column, such as "000123" or "1234567890123456789". A number
     * drops the leading zeros of the first, and rounds the second. Each
     * one is a defect, so a wrong value never shows. The round trip finds
     * the leading zeros. It accepts "9007199254740992", which a number
     * holds, so the check of the safe integer range comes first.
     */
    if (isAboveSafeRange) {
      return report(
        `cannot hold "${text}" exactly as a number, because its size is above ` +
          `${Number.MAX_SAFE_INTEGER}. Use fields.text for this value`
      )
    }

    /**
     * A string of digits that does not read back as the same text
     */
    if (hasLostDigits) {
      return report(
        `cannot hold "${text}" exactly as a number, because the number is ${parsed}. ` +
          'Use fields.text for this value'
      )
    }

    /**
     * A string that parses to a finite number becomes that number
     */
    if (isParsedNumber) {
      return parsed
    }

    return this.#reportNotNumber(value, report)
  }

  /**
   * Reports a value that is not a number. A number or a bigint shows as its
   * digits, and each other value as JSON.
   */
  #reportNotNumber(value: unknown, report: ReportDefect): undefined {
    const isNumeric = typeof value === 'number' || typeof value === 'bigint'
    const rendered = isNumeric ? String(value) : (JSON.stringify(value) ?? String(value))
    return report(`expected a number, got ${rendered}`)
  }
}
