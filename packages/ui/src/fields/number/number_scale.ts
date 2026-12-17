/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Convert between the units used by the form and the input. Preserve
 * `null` for an empty value and `undefined` for a missing limit.
 */
export interface NumberScale {
  /** Convert the stored value to the unit displayed in the input. */
  toDisplayValue(value: number | null): number | null
  /** Convert the edited value back to the stored unit. */
  toFormValue(inputValue: number | null): number | null
  /** Convert a minimum or maximum to the input unit. */
  toInputLimit(limit: number | undefined): number | undefined
}
