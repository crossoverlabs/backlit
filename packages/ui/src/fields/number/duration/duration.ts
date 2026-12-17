/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberDurationOptions } from '@usebacklit/protocol'

/**
 * Round the duration to the nearest second or millisecond, depending on
 * `storedUnit`. Split the result into the units that `Intl.DurationFormat`
 * expects.
 */
export class Duration {
  #totalInStoredUnits: number
  #isMilliseconds: boolean

  constructor(durationInStoredUnits: number, field: Pick<NumberDurationOptions, 'storedUnit'>) {
    this.#totalInStoredUnits = Math.round(durationInStoredUnits)
    this.#isMilliseconds = field.storedUnit === 'millisecond'
  }

  /**
   * Split the total into days, hours, minutes, seconds and any milliseconds. For
   * a negative duration, each nonzero part is negative.
   */
  toParts(): Partial<Record<Intl.DurationFormatUnit, number>> {
    const seconds = this.#isMilliseconds
      ? Math.trunc(this.#totalInStoredUnits / 1000)
      : this.#totalInStoredUnits

    return {
      days: Math.trunc(seconds / 86_400),
      hours: Math.trunc((seconds % 86_400) / 3600),
      minutes: Math.trunc((seconds % 3600) / 60),
      seconds: seconds % 60,
      ...(this.#isMilliseconds && { milliseconds: this.#totalInStoredUnits % 1000 }),
    }
  }

  /** Use narrow labels and omit zero units. Show zero seconds for a total of zero. */
  toFormat(): Intl.DurationFormatOptions {
    return { style: 'narrow', ...(this.#totalInStoredUnits === 0 && { secondsDisplay: 'always' }) }
  }
}
