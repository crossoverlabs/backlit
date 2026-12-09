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

/** Converts the stored value of a boolean field into the boolean of the protocol. */
export class BooleanRemapper {
  /**
   * Converts a boolean for a role that shows the value: `summary` and
   * `detail`. A key missing from the record is a defect.
   */
  remapShown(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): boolean | null | undefined {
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
   */
  read(value: unknown, report: ReportDefect): boolean | null | undefined {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'boolean') {
      return value
    }

    if (value === 0 || value === 1) {
      return value === 1
    }

    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase()

      if (normalized === 'true' || normalized === '1') {
        return true
      }

      if (normalized === 'false' || normalized === '0') {
        return false
      }
    }

    return report(`expected a boolean, got ${JSON.stringify(value)}`)
  }
}
