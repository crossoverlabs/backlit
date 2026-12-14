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
 * Converts the stored value of a text field into the string of the protocol.
 * `builtinRemappers` holds one instance for each role.
 */
export class TextRemapper {
  /**
   * Converts a text value for a role that shows the value: `summary` and
   * `detail`. A key missing from the record is a defect.
   *
   * @param value - The raw value of the field in the record
   * @param field - The node of the field
   * @param record - The whole record, to tell a missing key from a `null`
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const title = new TextRemapper().remapShown(record.title, node, record, report)
   * ```
   */
  remapShown(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): string | null | undefined {
    /**
     * A key missing from the record is a defect of the data
     */
    if (!Object.hasOwn(record, field.name)) {
      return report('the field is missing from the record')
    }

    return this.read(value, report)
  }

  /**
   * Reads a raw value as a string: a string stays, a finite number or a bigint
   * becomes a string, and `null` or `undefined` becomes `null`. Each other
   * value is a defect. The `input` role uses it alone, because a new form has
   * no record.
   *
   * @param value - The raw value to read
   * @param report - Receives the defect when the value is not a string
   *
   * @example
   * ```ts
   * const title = new TextRemapper().read(42, report)
   * ```
   */
  read(value: unknown, report: ReportDefect): string | null | undefined {
    const isFiniteNumber = typeof value === 'number' && Number.isFinite(value)

    /**
     * A missing value has no string
     */
    if (value === null || value === undefined) {
      return null
    }

    /**
     * A string stays as it is
     */
    if (typeof value === 'string') {
      return value
    }

    /**
     * A finite number becomes its digits
     */
    if (isFiniteNumber) {
      return String(value)
    }

    /**
     * A bigint becomes its digits
     */
    if (typeof value === 'bigint') {
      return String(value)
    }

    const rendered =
      typeof value === 'number' ? String(value) : (JSON.stringify(value) ?? String(value))
    return report(`expected a string, got ${rendered}`)
  }
}
