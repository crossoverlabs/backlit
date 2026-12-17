/**
 * Apply the theme’s `--tone-foreground` to text with a non-neutral tone. Omit
 * `data-tone` for neutral or missing tones so ordinary text keeps its inherited
 * color. The theme reserves muted text for empty values.
 */
export class TextTone {
  #tone: string | undefined

  constructor(tone: string | undefined) {
    this.#tone = tone === 'neutral' ? undefined : tone
  }

  /** Return the `data-tone` value or `undefined` for ordinary text. */
  toAttribute(): string | undefined {
    return this.#tone
  }

  /** Return the foreground color class for a non-neutral tone. */
  toClassName(): string | undefined {
    return this.#tone === undefined ? undefined : 'text-(--tone-foreground)'
  }
}
