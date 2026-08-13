/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { parse, stringify } from 'picoquery'
import type { SearchParams } from '@backlit/contract'

/*
 * The one configuration both functions share, which is the wire format:
 * bracket nesting for the zone level, and a repeated key for each member of
 * an array. The server holds the same pair; the two are duplicated on
 * purpose, so the contract package stays types-only.
 */
const FORMAT = {
  nesting: true,
  nestingSyntax: 'index',
  arrayRepeat: true,
  arrayRepeatSyntax: 'repeat',
} as const

/**
 * Parses a query string into the search state. A leading `?` is accepted,
 * since `window.location.search` and `new URL().search` carry one. The
 * rules, each pinned by a test:
 *
 * - A plain key is a root value. A `zone[name]` key is a zone's value.
 * - A key that repeats gives an array, in URL order. A key that appears
 *   once gives a string.
 * - An empty value gives an empty string; what empty means is decided by
 *   whatever consumes the value.
 * - A key that is both a scalar and a group (`queue=x&queue[status]=y`)
 *   keeps the group and drops the scalar.
 * - A deeper key (`a[b][c]=x`) passes through as a nested object. It is an
 *   invalid state, it cannot appear on its own, and the server-side filters
 *   ignore it.
 * - Unknown keys are kept. Parsing is spelling, not validation.
 */
export function parseSearchParams(queryString: string): SearchParams {
  const text = queryString.startsWith('?') ? queryString.slice(1) : queryString
  return parse(text, FORMAT) as SearchParams
}

/**
 * Serializes the search state into a query string without a leading `?` —
 * the inverse of `parseSearchParams`. Root values go under plain names, each
 * zone's values under `zone[name]`, one repeated key per array member. An
 * empty state gives an empty string.
 *
 * The brackets are written literally, not percent-encoded: the parse side
 * nests on literal brackets only, and this is what makes the pair
 * round-trip. Values stay fully encoded.
 */
export function stringifySearchParams(search: SearchParams): string {
  return stringify(search, FORMAT).replaceAll('%5B', '[').replaceAll('%5D', ']')
}
