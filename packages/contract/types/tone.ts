/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The semantic meaning a colour conveys ([[0053]]) — never a literal colour. The
 * renderer maps a tone to the theme's CSS variables, so the palette stays the
 * host's ([[0049]]); anything untoned renders neutral.
 *
 * It sits here rather than on the enum field because tone is not an enum
 * concern: an option's badge, a stat's trend and anything else presentational-by
 * -meaning name the same five things ([[0058]]). The set is closed for the reason
 * the field kind list is ([[0001]]) — a handful of meanings covers the cases, and
 * a closed set keeps every mapping total.
 */
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'
