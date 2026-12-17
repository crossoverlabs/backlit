/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Converts the value in the form to the number that the input shows, and
 * back, for a format that edits in another unit than it stores. A missing
 * value or limit stays missing.
 */
export interface NumberScale {
  /** The value in the form as the number that the input shows. */
  toShown(value: number | null): number | null
  /** The number that the person typed as the value for the form. */
  toValue(shown: number | null): number | null
  /** A limit of the field, in the unit of the value, in the unit of the input. */
  toLimit(limit: number | undefined): number | undefined
}
