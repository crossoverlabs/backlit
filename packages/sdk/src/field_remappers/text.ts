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

/** Converts the stored value of a text field into the string of the protocol. */
export class TextRemapper {
  /**
   * Converts a text value for a role that shows the value: `summary` and
   * `detail`. A key missing from the record is a defect.
   */
  remapShown(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): string | null | undefined {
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
   */
  read(value: unknown, report: ReportDefect): string | null | undefined {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'string') {
      return value
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value)
    }

    if (typeof value === 'bigint') {
      return String(value)
    }

    const rendered =
      typeof value === 'number' ? String(value) : (JSON.stringify(value) ?? String(value))
    return report(`expected a string, got ${rendered}`)
  }
}
