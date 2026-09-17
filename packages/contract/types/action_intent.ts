/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * What an action does to the data ([[0183]]) — never a literal colour. The
 * renderer maps an intent to the theme's CSS variables, so the palette stays
 * the host's ([[0049]]); anything untoned renders neutral.
 *
 * It is not `Tone` ([[0053]]). A tone reports the state of a thing: the state
 * of a record, the direction of a stat, the type of a message. An action has no
 * state. It has an effect, which happens after a click, and that is what this
 * names. The two sets never share a value.
 *
 * - `destructive` removes data, and the person cannot get it back.
 * - `neutral` is every other action.
 *
 * The set is closed for the reason the field kind list is ([[0001]]) — a
 * closed set keeps every mapping total. It holds two values because only one
 * effect has been found that a renderer cannot infer and that a person must be
 * warned about.
 */
export type ActionIntent = 'neutral' | 'destructive'
