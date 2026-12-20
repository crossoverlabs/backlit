/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** Flatten intersections so IDE hover previews show one object type. */
export type Prettify<T> = { [K in keyof T]: T[K] } & {}
