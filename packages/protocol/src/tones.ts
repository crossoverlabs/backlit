/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Register tone names such as `success` and `danger`. The server sends the name
 * and the client theme supplies the color. Add tones through declaration
 * merging.
 *
 * ```ts
 * declare module '@usebacklit/protocol' {
 *   interface Tones {
 *     brand: 'brand'
 *   }
 * }
 * ```
 *
 * Define the tone’s colors for light and dark mode in your stylesheet.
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
 * Tones without a matching rule use neutral styling.
 */
export interface Tones {
  neutral: 'neutral'
  info: 'info'
  success: 'success'
  warning: 'warning'
  danger: 'danger'
}

/** The name of one tone of the `Tones` registry. */
export type Tone = Tones[keyof Tones]
