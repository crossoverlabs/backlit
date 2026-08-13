/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** One namespace's search values. A repeated key arrives as an array. */
export type SearchValues = Record<string, string | string[]>

/**
 * One page's search state. A string or array at the top level is a root
 * value. An object value is one zone's group, under the zone's name:
 *
 * ```
 * ?status=active&queue[status]=paid&queue[status]=pending
 * → { status: 'active', queue: { status: ['paid', 'pending'] } }
 * ```
 *
 * The URL is the single source of this state ([[0023]]), and the spelling
 * above exists only in the parse and stringify pair each side holds — the
 * client's when it reads and writes the URL, the server's when it fills the
 * request context. Everything between them works with the object.
 *
 * Two rules follow from the flat shape. A root filter must not use the name
 * of a zone in its view — the server refuses that declaration. And unknown
 * keys pass through in both directions: the state can carry values that are
 * not filters, and a write puts them back unchanged.
 */
export type SearchParams = Record<string, string | string[] | SearchValues>
