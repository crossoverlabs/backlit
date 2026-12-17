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
 * A length of time in seconds, or in milliseconds with
 * `storedUnit: 'millisecond'`. It rounds to a whole stored unit, and splits
 * into days, hours, minutes and seconds, and milliseconds with
 * `storedUnit: 'millisecond'`, because `Intl.DurationFormat` takes units, not
 * a total. 187,450 seconds shows as "2d 4h 4m 10s".
 */
export class Duration {
  #total: number
  #isMilliseconds: boolean

  constructor(value: number, field: Pick<NumberDurationOptions, 'storedUnit'>) {
    this.#total = Math.round(value)
    this.#isMilliseconds = field.storedUnit === 'millisecond'
  }

  /**
   * The amount of each unit, for `Intl.DurationFormat`: 187,450 seconds is
   * `{ days: 2, hours: 4, minutes: 4, seconds: 10 }`. A negative duration
   * gives a negative amount in each unit.
   */
  toParts(): Partial<Record<Intl.DurationFormatUnit, number>> {
    const seconds = this.#isMilliseconds ? Math.trunc(this.#total / 1000) : this.#total

    return {
      days: Math.trunc(seconds / 86_400),
      hours: Math.trunc((seconds % 86_400) / 3600),
      minutes: Math.trunc((seconds % 3600) / 60),
      seconds: seconds % 60,
      ...(this.#isMilliseconds && { milliseconds: this.#total % 1000 }),
    }
  }

  /**
   * The options of `Intl.DurationFormat`: the narrow style, which shows each
   * unit that is not zero. A total of zero shows its seconds, as "0s".
   */
  toFormat(): Intl.DurationFormatOptions {
    return { style: 'narrow', ...(this.#total === 0 && { secondsDisplay: 'always' }) }
  }
}
