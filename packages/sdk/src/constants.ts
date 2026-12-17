/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Request header that tells the server which zone ID to use when refreshing a
 * zone. A nonempty ID overrides the default.
 *
 * @example
 * ```ts
 * const zoneId = request.headers.get(ZONE_ID_HEADER)
 * ```
 */
export const ZONE_ID_HEADER = 'x-backlit-zone-id'
