/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberScale } from './number_scale.ts'

/** The scale of a format that edits in the unit that it stores: each number stays as it is. */
export class SameUnitScale implements NumberScale {
  toShown(value: number | null): number | null {
    return value
  }

  toValue(shown: number | null): number | null {
    return shown
  }

  toLimit(limit: number | undefined): number | undefined {
    return limit
  }
}
