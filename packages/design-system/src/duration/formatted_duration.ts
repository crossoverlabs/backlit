/**
 * A length of time with the options of `Intl.DurationFormat`, in the locale
 * of the browser. The value gives the amount of each unit, such as
 * `{ hours: 1, minutes: 30 }`. With no format, it shows in the short style:
 * "1 hr, 30 min".
 */
export class FormattedDuration {
  #value: Partial<Record<Intl.DurationFormatUnit, number>>
  #format: Intl.DurationFormatOptions | undefined

  constructor(
    value: Partial<Record<Intl.DurationFormatUnit, number>>,
    format?: Intl.DurationFormatOptions
  ) {
    this.#value = value
    this.#format = format
  }

  /** The text, such as "1 hr, 30 min". */
  toText(): string {
    return new Intl.DurationFormat(undefined, this.#format).format(this.#value)
  }
}
