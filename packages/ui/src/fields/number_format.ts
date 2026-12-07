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
 *
 * `percent` shows the ratio with the sign of the locale: 0.0342 shows as
 * "3.4%". With no `decimals`, it shows at most 1 fraction digit.
 */
export function numberFormatOptions(field: NumberField): Intl.NumberFormatOptions {
  if (field.format === 'integer') {
    return { maximumFractionDigits: 0 }
  }

  if (field.format === 'identifier') {
    return { useGrouping: false, maximumFractionDigits: 0 }
  }

  const fractionDigits = numberFractionDigits(field)

  if (field.format === 'percent') {
    return { style: 'percent', ...(fractionDigits ?? { maximumFractionDigits: 1 }) }
  }

  return fractionDigits ?? {}
}

/**
 * Maps the options of a number field to the options of `Intl.NumberFormat`
 * for its input. A percentage edits in percent units with a fixed "%" after
 * the value, so its input formats a plain number. Each other format edits as
 * it shows.
 */
export function numberInputFormatOptions(field: NumberField): Intl.NumberFormatOptions {
  if (field.format === 'percent') {
    return numberFractionDigits(field) ?? {}
  }

  return numberFormatOptions(field)
}

/** Fixes both fraction digits at `decimals`, when the field sets it. */
function numberFractionDigits(field: NumberField): Intl.NumberFormatOptions | undefined {
  if (field.decimals === undefined) {
    return undefined
  }

  return {
    minimumFractionDigits: field.decimals,
    maximumFractionDigits: field.decimals,
  }
}
