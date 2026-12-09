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

/** Converts the stored value of a number field into the number of the protocol. */
export class NumberRemapper {
  /**
   * Converts a number for a role that shows the value: `summary` and
   * `detail`. A key missing from the record is a defect.
   */
  remapShown(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): number | null | undefined {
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
   */
  read(value: unknown, report: ReportDefect): number | null | undefined {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value
    }

    if (
      typeof value === 'bigint' &&
      value >= BigInt(Number.MIN_SAFE_INTEGER) &&
      value <= BigInt(Number.MAX_SAFE_INTEGER)
    ) {
      return Number(value)
    }

    if (typeof value === 'string') {
      const text = value.trim()

      if (text !== '') {
        const parsed = Number(text)

        /*
         * A string of digits can be an identifier from a text column or an
         * `int8` column, such as "000123" or "1234567890123456789". A number
         * drops the leading zeros of the first, and rounds the second. Each
         * one is a defect, so a wrong value never shows. The round trip finds
         * the leading zeros. It accepts "9007199254740992", which a number
         * holds, so the check of the safe integer range comes first.
         */
        if (/^-?\d+$/.test(text)) {
          if (!Number.isSafeInteger(parsed)) {
            return report(
              `cannot hold "${text}" exactly as a number, because its size is above ` +
                `${Number.MAX_SAFE_INTEGER}. Use fields.text for this value`
            )
          }
          if (String(parsed) !== text) {
            return report(
              `cannot hold "${text}" exactly as a number, because the number is ${parsed}. ` +
                'Use fields.text for this value'
            )
          }
        }

        if (Number.isFinite(parsed)) {
          return parsed
        }
      }
    }

    const rendered =
      typeof value === 'number' || typeof value === 'bigint'
        ? String(value)
        : (JSON.stringify(value) ?? String(value))
    return report(`expected a number, got ${rendered}`)
  }
}
