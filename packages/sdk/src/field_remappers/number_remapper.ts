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

const MIN_SAFE_BIGINT = BigInt(Number.MIN_SAFE_INTEGER)
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER)
const DECIMAL_TEXT = /^[+-]?\d+(?:\.\d+)?$/

/**
 * Normalize stored numbers for the protocol. All built-in roles share one
 * `NumberRemapper`.
 */
export class NumberRemapper {
  /**
   * Normalize a number for the Summary or Detail role. Report a defect if the
   * record lacks the field.
   */
  remapForDisplay(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): number | null | undefined {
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
   * Accept finite numbers, bigints within the safe integer range and decimal
   * strings that parse to finite numbers without losing leading zeros or
   * integer precision. Map `null` and `undefined` to `null`. Report other
   * values as defects.
   */
  normalizeValue(value: unknown, report: ReportDefect): number | null | undefined {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value
    }

    if (typeof value === 'bigint' && value >= MIN_SAFE_BIGINT && value <= MAX_SAFE_BIGINT) {
      return Number(value)
    }

    if (typeof value !== 'string') {
      report(`expected a number, got ${this.#renderValue(value)}`)
      return undefined
    }

    return this.#readText(value, report)
  }

  /**
   * Parse a decimal string. Reject non-decimal formats (hex, binary,
   * scientific notation), leading zeros that would be lost, and integers
   * outside the safe integer range.
   */
  #readText(value: string, report: ReportDefect): number | undefined {
    const text = value.trim()
    if (!DECIMAL_TEXT.test(text)) {
      report(`expected a number, got ${this.#renderValue(value)}`)
      return undefined
    }

    const parsed = Number(text)
    const unsigned = text.startsWith('+') || text.startsWith('-') ? text.slice(1) : text
    const [integerPart = ''] = unsigned.split('.')

    if (!unsigned.includes('.') && !Number.isSafeInteger(parsed)) {
      report(
        `"${text}" is outside the safe integer range (±` +
          `${Number.MAX_SAFE_INTEGER}). Use fields.text for this value`
      )
      return undefined
    }

    if (integerPart.length > 1 && integerPart.startsWith('0')) {
      report(
        `converting "${text}" to a number changes it to ${parsed}. ` +
          'Use fields.text for this value'
      )
      return undefined
    }

    if (!Number.isFinite(parsed)) {
      report(`expected a number, got ${this.#renderValue(value)}`)
      return undefined
    }

    return parsed === 0 ? 0 : parsed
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
