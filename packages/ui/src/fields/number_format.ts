/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField } from '@usebacklit/protocol'

/**
 * Maps the options of a number field to the options of `Intl.NumberFormat`.
 * The summary, the detail and the input of a number use it, so a number
 * shows and edits in the same way. `decimals` fixes the fraction digits: with
 * `2`, 1.5 shows as "1.50", and the input rounds a typed value to 2 digits.
 * Each format adds its options here.
 *
 * `integer` shows no fraction digits, and ignores `decimals`: 3.7 shows as
 * "4". The input then takes only whole numbers.
 *
 * `identifier` shows no group separators and no fraction digits, and ignores
 * `decimals`. The input then takes only whole numbers, such as 104213.
 */
export function numberFormatOptions(field: NumberField): Intl.NumberFormatOptions {
  if (field.format === 'integer') {
    return { maximumFractionDigits: 0 }
  }

  if (field.format === 'identifier') {
    return { useGrouping: false, maximumFractionDigits: 0 }
  }

  if (field.decimals === undefined) {
    return {}
  }

  return {
    minimumFractionDigits: field.decimals,
    maximumFractionDigits: field.decimals,
  }
}
