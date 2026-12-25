/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * A raw value parsed from URL query state under `v[...]` or `e[embedId][...]`.
 * Leaves are always strings or string arrays; nested bracket segments produce
 * a `RawStateRecord`.
 */
export type RawStateValue = string | string[] | RawStateRecord

/**
 * A map of raw URL transport state keys to parsed values for a view (`v`) or
 * an embedded zone (`e[embedId]`).
 *
 * ```json
 * { "page": "2", "status": ["paid", "open"], "filter": { "currency": "USD" } }
 * ```
 */
export type RawStateRecord = {
  [key: string]: RawStateValue
}
