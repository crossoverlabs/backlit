/**
 * The tone of a text, such as the number of a stock count in `warning`. The
 * text draws in `--tone-foreground`, which the rule `[data-tone='<name>']` of
 * the theme sets.
 *
 * A `neutral` tone draws as normal text. The theme gives `neutral` the muted
 * colour, and the muted colour means an empty value. So a text writes no
 * `data-tone` for `neutral`, and for no tone.
 */
export class TextTone {
  #tone: string | undefined

  constructor(tone: string | undefined) {
    this.#tone = tone === 'neutral' ? undefined : tone
  }

  /** The value of `data-tone`, or `undefined` when the text draws as normal text. */
  toAttribute(): string | undefined {
    return this.#tone
  }

  /** The class that draws the text in `--tone-foreground`, or `undefined` with no tone. */
  toClassName(): string | undefined {
    return this.#tone === undefined ? undefined : 'text-(--tone-foreground)'
  }
}
