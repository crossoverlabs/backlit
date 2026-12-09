/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberDurationInputUnit, NumberDurationOptions } from '@usebacklit/protocol'

import type { NumberScale } from '../number_scale.ts'

/** The seconds in each unit that a duration edits in. */
const SECONDS: Record<NumberDurationInputUnit, number> = {
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86_400,
}

/**
 * The unit that the input of a duration edits in, such as `minute`. The form
 * holds the stored unit, seconds or milliseconds, and the input shows the
 * number in this unit: 5,400 seconds is 90 in a `minute` input, and so is
 * 5,400,000 milliseconds. The value and the limits convert, and `step` stays
 * in this unit.
 */
export class DurationInputUnit implements NumberScale {
  #name: NumberDurationInputUnit
  #stored: number

  private constructor(
    name: NumberDurationInputUnit,
    field: Pick<NumberDurationOptions, 'storedUnit'>
  ) {
    this.#name = name
    this.#stored = SECONDS[name] * (field.storedUnit === 'millisecond' ? 1000 : 1)
  }

  /**
   * The input unit of a field, `minute` when the field has none, or
   * `undefined` when the field names a unit that a duration does not edit
   * in, such as `millisecond`. The type of the field allows only the units
   * of a duration, and the check guards the data that the server sends.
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

  /** The value in the form, in the stored unit, as the number that the input shows. */
  toShown(value: number | null): number | null {
    return value === null ? null : value / this.#stored
  }

  /** The number that the person typed as a whole stored unit for the form. */
  toValue(shown: number | null): number | null {
    return shown === null ? null : Math.round(shown * this.#stored)
  }

  /** A limit of the field, in the stored unit, in this unit. */
  toLimit(limit: number | undefined): number | undefined {
    return limit === undefined ? undefined : limit / this.#stored
  }

  /**
   * The short label of the unit, on the side where the locale puts it:
   * `{ suffix: 'min' }` for `minute` in en.
   */
  marker(): { prefix: string } | { suffix: string } {
    const parts = new Intl.NumberFormat(undefined, {
      style: 'unit',
      unit: this.#name,
      unitDisplay: 'short',
    }).formatToParts(1)
    const label = parts.find((part) => part.type === 'unit')?.value ?? this.#name
    const labelIndex = parts.findIndex((part) => part.type === 'unit')
    const numberIndex = parts.findIndex((part) => part.type === 'integer')

    return labelIndex < numberIndex ? { prefix: label } : { suffix: label }
  }
}
