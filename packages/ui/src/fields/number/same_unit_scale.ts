/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberScale } from './number_scale.ts'

/** No conversion is needed when the form and input use the same unit. */
export class SameUnitScale implements NumberScale {
  toDisplayValue(value: number | null): number | null {
    return value
  }

  toFormValue(inputValue: number | null): number | null {
    return inputValue
  }

  toInputLimit(limit: number | undefined): number | undefined {
    return limit
  }
}
