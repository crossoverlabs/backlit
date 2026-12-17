/**
 * Divide the value by the maximum and clamp the result to the range 0–1. A
 * nonpositive maximum leaves the meter empty.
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
