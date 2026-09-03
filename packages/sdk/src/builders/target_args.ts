/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_TARGET_ARG_UNDEFINED } from '../errors.ts'

/** Refuses a target address that contains an undefined arg. */
export function assertTargetArgsAreDefined(
  resource: string,
  target: string,
  args: readonly unknown[] | undefined
): void {
  const index = args?.findIndex((arg) => arg === undefined) ?? -1
  if (index !== -1) {
    throw new E_TARGET_ARG_UNDEFINED([resource, target, index + 1])
  }
}
