/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The open registry of tones. A tone names the meaning of a colour, such as
 * `success` or `danger`. The server sends only the name of the tone, and the
 * theme of the client gives its colour.
 *
 * An app adds a tone by merging it into this interface:
 *
 * ```ts
 * declare module '@usebacklit/protocol' {
 *   interface Tones {
 *     brand: 'brand'
 *   }
 * }
 * ```
 *
 * The app then gives the colour of the tone with one CSS rule, in light mode
 * and in dark mode:
 *
 * ```css
 * [data-tone='brand'] {
 *   --tone: var(--color-violet-500);
 *   --tone-foreground: var(--color-violet-600);
 * }
 *
 * .dark [data-tone='brand'] {
 *   --tone-foreground: var(--color-violet-400);
 * }
 * ```
 *
 * A tone with no rule draws as `neutral`.
 */
export interface Tones {
  neutral: 'neutral'
  info: 'info'
  success: 'success'
  warning: 'warning'
  danger: 'danger'
}

/** The name of one tone of the `Tones` registry. */
export type Tone = keyof Tones
