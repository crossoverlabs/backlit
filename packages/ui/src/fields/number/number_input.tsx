/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'

import { CurrencyInput } from './currency/currency_input.tsx'
import { DurationInput } from './duration/duration_input.tsx'
import { FileSizeInput } from './file_size/file_size_input.tsx'
import { IdentifierInput } from './identifier/identifier_input.tsx'
import { IntegerInput } from './integer/integer_input.tsx'
import { PercentInput } from './percent/percent_input.tsx'
import { PlainNumberInput } from './plain/plain_number_input.tsx'
import { UnitInput } from './unit/unit_input.tsx'
import type { FieldInputProps } from '../../types.ts'

/**
 * Choose an input for the field format. If the format is missing or
 * unknown, use a plain number input.
 */
export function NumberInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input' }>>
): React.ReactElement {
  const { field } = props

  switch (field.format) {
    case 'integer':
      return <IntegerInput {...props} />
    case 'identifier':
      return <IdentifierInput {...props} field={field} />
    case 'percent':
      return <PercentInput {...props} field={field} />
    case 'currency':
      return <CurrencyInput {...props} field={field} />
    case 'unit':
      return <UnitInput {...props} field={field} />
    case 'fileSize':
      return <FileSizeInput {...props} field={field} />
    case 'duration':
      return <DurationInput {...props} field={field} />
    default:
      return <PlainNumberInput {...props} />
  }
}
