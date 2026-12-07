/*
 * @usebacklit/test-workerd
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** The `workerd` package ships no types. These are the exports of its `lib/main.js`. */
declare module 'workerd' {
  /** The path of the `workerd` binary. */
  const binary: string
  export default binary

  /** The newest compatibility date that this `workerd` supports, such as `2026-12-01`. */
  export const compatibilityDate: string

  /** The version of the package, such as `1.20261201.1`. */
  export const version: string
}
