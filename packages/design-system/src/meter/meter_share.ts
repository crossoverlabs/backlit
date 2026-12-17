/**
 * The share of a meter: a value against a total, such as emails sent of
 * recipients. The fill is `value / max`, kept between 0 and 1: a value above
 * `max` fills the track and stops, and a negative value leaves it empty. A
 * `max` of 0 or less has no share, so the fill is 0.
 */
export class MeterShare {
  #value: number
  #max: number

  constructor(value: number, max: number) {
    this.#value = value
    this.#max = max
  }

  /** The part of the track that the meter fills, from 0 to 1. */
  toFill(): number {
    return this.#max > 0 ? Math.min(Math.max(this.#value / this.#max, 0), 1) : 0
  }

  /** The fill as a whole percentage in the locale of the browser, such as "42%". */
  toPercentText(): string {
    return new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 }).format(
      this.toFill()
    )
  }
}
