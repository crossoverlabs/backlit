/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** One scope's search values. A repeated key arrives as an array. */
export type SearchValues = Record<string, string | string[]>

/**
 * One registered keyword's group ([[0124]]). A string or array is a
 * view-scope field. An object is one zone's values, under the zone's name.
 */
export type KeywordGroup = Record<string, string | string[] | SearchValues>

/**
 * One page's search state. Each atom kind's values sit under its registered
 * keyword ([[0124]]):
 *
 * ```
 * ?f[name]=virk&p[page]=2&f[orders][date-range]=aa..bb
 * → { f: { name: 'virk', orders: { 'date-range': 'aa..bb' } }, p: { page: '2' } }
 * ```
 *
 * A registered keyword's value is always a `KeywordGroup` — a keyword is
 * never a bare scalar. The `string | string[]` arm exists only for unknown
 * keys: the URL can carry keys that are not registered state, the parse
 * converts spelling and does not validate ([[0110]]), and a write puts them
 * back unchanged.
 *
 * The URL is the single source of this state ([[0023]]), and the spelling
 * above exists only in the parse and stringify pair each side holds — the
 * client's when it reads and writes the URL, the server's when it fills the
 * request context. Everything between them works with the object.
 *
 * One rule follows from the shape: a zone name must not equal a view-scope
 * field name of the same kind. The server refuses that declaration on every
 * request ([[0124]]).
 */
export type SearchParams = Record<string, string | string[] | KeywordGroup>
