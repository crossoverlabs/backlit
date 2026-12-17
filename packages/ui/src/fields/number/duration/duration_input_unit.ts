/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberDurationInputUnit, NumberDurationOptions } from '@usebacklit/protocol'

import type { NumberMarkers } from '../affixes.ts'
import { FormatMarker } from '../format_marker.ts'
import type { NumberScale } from '../number_scale.ts'

/** Seconds per input unit. */
const SECONDS: Record<NumberDurationInputUnit, number> = {
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86_400,
}

/**
 * Convert the stored duration and its limits to the input unit. For example,
 * a minute input displays 90 for both 5,400 seconds and 5,400,000 milliseconds.
 * The step is already in the input unit.
 */
export class DurationInputUnit implements NumberScale {
  #name: NumberDurationInputUnit
  #storedUnitsPerInputUnit: number

  private constructor(
    name: NumberDurationInputUnit,
    field: Pick<NumberDurationOptions, 'storedUnit'>
  ) {
    this.#name = name
    this.#storedUnitsPerInputUnit = SECONDS[name] * (field.storedUnit === 'millisecond' ? 1000 : 1)
  }

  /**
   * Default to minutes if the server omits the unit. Return `undefined` for
   * an unsupported input unit, such as milliseconds.
   */
  static fromField(
    field: Pick<NumberDurationOptions, 'inputUnit' | 'storedUnit'>
  ): DurationInputUnit | undefined {
    const name = field.inputUnit ?? 'minute'
    if (!Object.hasOwn(SECONDS, name)) {
      return undefined
    }
    return new DurationInputUnit(name, field)
  }

  /** The default input unit, `minute`, with the stored unit of the field. */
  static fallback(field: Pick<NumberDurationOptions, 'storedUnit'>): DurationInputUnit {
    return new DurationInputUnit('minute', field)
  }

  /** Convert seconds or milliseconds to the input unit. */
  toDisplayValue(value: number | null): number | null {
    return value === null ? null : value / this.#storedUnitsPerInputUnit
  }

  /** Round the duration to the nearest whole second or millisecond. */
  toFormValue(inputValue: number | null): number | null {
    return inputValue === null ? null : Math.round(inputValue * this.#storedUnitsPerInputUnit)
  }

  /** Convert a duration limit to the input unit. */
  toInputLimit(limit: number | undefined): number | undefined {
    return limit === undefined ? undefined : limit / this.#storedUnitsPerInputUnit
  }

  /**
   * The short label of the unit, on the side where the locale puts it:
   * `{ suffix: 'min' }` for `minute` in en.
   */
  marker(): NumberMarkers {
    return new FormatMarker(
      { style: 'unit', unit: this.#name, unitDisplay: 'short' },
      'unit'
    ).toMarkers()
  }
}
