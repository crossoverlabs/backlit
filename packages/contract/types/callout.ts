/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from './tone.ts'

/**
 * A short notice sitting with the thing it is about — that a setting has a
 * catch, that a field will behave in a way the reader would not expect, that an
 * order is on hold.
 *
 * It is content rather than chrome, so it goes wherever a block goes: inside the
 * panel it qualifies, or on its own in a band. A notice about the whole page and
 * a notice about one setting are the same node in two places.
 *
 * The tone is a meaning, not a colour — whatever draws it decides how a warning
 * looks. An untoned notice reads as neutral information.
 */
export type CalloutNode = {
  kind: 'callout'
  /** What the notice says. */
  text: string
  /** A line above the text, for a notice that needs naming before it is read. */
  title?: string
  /** How seriously to take it. */
  tone?: Tone
  /** An icon token resolved by the client's registry, never a glyph. */
  icon?: string
}
