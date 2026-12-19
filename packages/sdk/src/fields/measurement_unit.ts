/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberSimpleUnit } from '@usebacklit/protocol'

import type { ReportDefect } from '../types/main.ts'

/**
 * Simple units supported by `Intl.NumberFormat` under ECMA-402. The protocol
 * package exports only types, so the SDK needs this list to validate units at
 * runtime.
 */
const SIMPLE_UNITS: ReadonlySet<string> = new Set<NumberSimpleUnit>([
  'acre',
  'bit',
  'byte',
  'celsius',
  'centimeter',
  'day',
  'degree',
  'fahrenheit',
  'fluid-ounce',
  'foot',
  'gallon',
  'gigabit',
  'gigabyte',
  'gram',
  'hectare',
  'hour',
  'inch',
  'kilobit',
  'kilobyte',
  'kilogram',
  'kilometer',
  'liter',
  'megabit',
  'megabyte',
  'meter',
  'microsecond',
  'mile',
  'mile-scandinavian',
  'milliliter',
  'millimeter',
  'millisecond',
  'minute',
  'month',
  'nanosecond',
  'ounce',
  'percent',
  'petabyte',
  'pound',
  'second',
  'stone',
  'terabit',
  'terabyte',
  'week',
  'yard',
  'year',
])

/**
 * Validate a measurement unit supported by `Intl.NumberFormat` (a simple unit
 * or two simple units joined by `-per-`) and report defects for missing or
 * unsupported units.
 */
export class MeasurementUnit {
  #value: unknown

  constructor(value: unknown) {
    this.#value = value
  }

  /**
   * Return `true` when the value is a supported measurement unit. Otherwise
   * report a defect and return `false`.
   */
  validate(report: ReportDefect): boolean {
    if (this.#value === undefined) {
      report('missing measurement unit')
      return false
    }

    if (!this.#isSupportedUnit()) {
      report(`expected a unit supported by Intl.NumberFormat, got ${this.#renderValue()}`)
      return false
    }

    return true
  }

  #isSupportedUnit(): boolean {
    if (typeof this.#value !== 'string') {
      return false
    }

    const parts = this.#value.split('-per-')
    return parts.length <= 2 && parts.every((part) => SIMPLE_UNITS.has(part))
  }

  #renderValue(): string {
    if (
      typeof this.#value === 'number' ||
      typeof this.#value === 'bigint' ||
      typeof this.#value === 'symbol'
    ) {
      return String(this.#value)
    }

    try {
      return JSON.stringify(this.#value) ?? String(this.#value)
    } catch (error) {
      if (error instanceof TypeError) {
        return String(this.#value)
      }
      throw error
    }
  }
}
