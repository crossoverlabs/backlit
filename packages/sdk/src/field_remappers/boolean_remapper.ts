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
 * Converts the stored value of a boolean field into the boolean of the
 * protocol. `builtinRemappers` holds one instance for each role.
 */
export class BooleanRemapper {
  /**
   * Converts a boolean for a role that shows the value: `summary` and
   * `detail`. A key missing from the record is a defect.
   *
   * @param value - The raw value of the field in the record
   * @param field - The node of the field
   * @param record - The whole record, to tell a missing key from a `null`
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const isPaid = new BooleanRemapper().remapShown(record.isPaid, node, record, report)
   * ```
   */
  remapShown(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): boolean | null | undefined {
    /**
     * A key missing from the record is a defect of the data
     */
    if (!Object.hasOwn(record, field.name)) {
      return report('the field is missing from the record')
    }

    return this.read(value, report)
  }

  /**
   * Reads a raw value as a boolean: `true`, `false`, `1`, `0`, and the strings
   * `"true"`, `"false"`, `"1"` and `"0"` in any case. A missing value is
   * `null`. Each other value is a defect. The `input` role uses it alone,
   * because a new form has no record.
   *
   * @param value - The raw value to read
   * @param report - Receives the defect when the value is not a boolean
   *
   * @example
   * ```ts
   * const isPaid = new BooleanRemapper().read('TRUE', report)
   * ```
   */
  read(value: unknown, report: ReportDefect): boolean | null | undefined {
    /**
     * A missing value has no boolean
     */
    if (value === null || value === undefined) {
      return null
    }

    /**
     * A boolean stays as it is
     */
    if (typeof value === 'boolean') {
      return value
    }

    /**
     * `1` and `0` are the booleans of a numeric column
     */
    const isBinaryNumber = value === 0 || value === 1
    if (isBinaryNumber) {
      return value === 1
    }

    /**
     * Each other value that is not a string is a defect
     */
    if (typeof value !== 'string') {
      return report(`expected a boolean, got ${JSON.stringify(value)}`)
    }

    return this.#readText(value, report)
  }

  /**
   * Reads a string as a boolean: `"true"` and `"1"` are true, and `"false"`
   * and `"0"` are false, in any case and with spaces around. Each other
   * string is a defect.
   */
  #readText(value: string, report: ReportDefect): boolean | undefined {
    const normalized = value.trim().toLowerCase()
    const isTrueText = normalized === 'true' || normalized === '1'
    const isFalseText = normalized === 'false' || normalized === '0'

    /**
     * A text of true
     */
    if (isTrueText) {
      return true
    }

    /**
     * A text of false
     */
    if (isFalseText) {
      return false
    }

    return report(`expected a boolean, got ${JSON.stringify(value)}`)
  }
}
