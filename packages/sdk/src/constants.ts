/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The header in which the client sends the ID of the zone node that it
 * refreshes. A zone gives its node this ID, in place of its default ID.
 *
 * @example
 * ```ts
 * const zoneId = request.headers.get(ZONE_ID_HEADER)
 * ```
 */
export const ZONE_ID_HEADER = 'x-backlit-zone-id'
