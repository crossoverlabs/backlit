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
   */
  remapForDisplay(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    report: ReportDefect
  ): string | null | undefined {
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
   * Preserve strings and convert finite numbers and bigints to strings. Map
   * `null` and `undefined` to `null`. Report other values as defects.
   */
  normalizeValue(value: unknown, report: ReportDefect): string | null | undefined {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'string') {
      return value
    }

    if ((typeof value === 'number' && Number.isFinite(value)) || typeof value === 'bigint') {
      return String(value)
    }

    report(`expected a string, got ${this.#renderValue(value)}`)
    return undefined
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
