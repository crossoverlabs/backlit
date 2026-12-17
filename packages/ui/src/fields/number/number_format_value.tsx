/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { CurrencyValue } from './currency/currency_value.tsx'
import { DurationValue } from './duration/duration_value.tsx'
import { FileSizeValue } from './file_size/file_size_value.tsx'
import { IdentifierValue } from './identifier/identifier_value.tsx'
import { IntegerValue } from './integer/integer_value.tsx'
import { PercentValue } from './percent/percent_value.tsx'
import { PlainNumberValue } from './plain/plain_number_value.tsx'
import { UnitValue } from './unit/unit_value.tsx'
import type { NumberFormatValueProps } from './number_display_component.ts'

/**
 * Choose a component based on the field format. Missing and unknown formats
 * fall back to plain numbers. Identifiers, file sizes and durations always
 * use their own display because they have no compact variant.
 *
 * A bar shows the prefix before the current value and the suffix after the
 * maximum. Identifiers use only the prefix, inside the chip.
 */
export function NumberFormatValue({
  field,
  value,
  numberDisplay: NumberDisplay,
  prefix,
  suffix,
}: NumberFormatValueProps): React.ReactNode {
  const affixes = { prefix, suffix }

  switch (field.format) {
    case 'integer':
      return <IntegerValue field={field} value={value} numberDisplay={NumberDisplay} {...affixes} />
    case 'identifier':
      return <IdentifierValue value={value} prefix={prefix} />
    case 'percent':
      return <PercentValue field={field} value={value} numberDisplay={NumberDisplay} {...affixes} />
    case 'currency':
      return (
        <CurrencyValue field={field} value={value} numberDisplay={NumberDisplay} {...affixes} />
      )
    case 'unit':
      return <UnitValue field={field} value={value} numberDisplay={NumberDisplay} {...affixes} />
    case 'fileSize':
      return <FileSizeValue field={field} value={value} {...affixes} />
    case 'duration':
      return <DurationValue field={field} value={value} {...affixes} />
    default:
      return (
        <PlainNumberValue field={field} value={value} numberDisplay={NumberDisplay} {...affixes} />
      )
  }
}
