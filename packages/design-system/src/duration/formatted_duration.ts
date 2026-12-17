/**
 * Use `Intl.DurationFormat` to format units such as `{ hours: 1, minutes: 30
 * }` in the browser locale. The default short style produces text such as "1
 * hr, 30 min".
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
