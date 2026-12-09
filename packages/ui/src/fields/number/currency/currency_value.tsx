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

import { Currency } from './currency.ts'
import { KnownCurrencyValue } from './known_currency_value.tsx'
import { MissingCurrencyValue } from './missing_currency_value.tsx'
import type { NumberFormatValueProps } from '../number_text.ts'

/**
 * An amount of money. It chooses by the value and the currency of the field.
 * A value that is not a number draws as "—". An amount with no currency code
 * of three letters draws as "—", and reports a defect once. Each other
 * amount shows with the symbol of its currency.
 */
export function CurrencyValue({
  text: Text,
  ...props
}: NumberFormatValueProps<Extract<NumberField, { format: 'currency' }>>): React.ReactNode {
  const currency = Currency.fromField(props.field)

  if (typeof props.value !== 'number') {
    return <Text value={null} />
  }
  if (currency === undefined) {
    return <MissingCurrencyValue fieldName={props.field.name} text={Text} />
  }
  return <KnownCurrencyValue {...props} text={Text} value={props.value} currency={currency} />
}
