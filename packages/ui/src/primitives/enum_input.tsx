/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { EnumField } from '@backlit/contract'
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from '@backlit/design-system'

import type { FieldInputProps } from '../types.ts'

/**
 * Edits an `enum` field as a select over its options. The options travel on
 * the field, so the control never fetches anything.
 *
 * For now every enum edits this way: the `radio` and `checkboxes` variants and
 * `many` cardinality render as a single select until their controls exist,
 * which keeps the field editable rather than leaving a gap.
 *
 * The select is a popup rather than a native element, so it cannot register a
 * ref the way a text input does — it goes through the form's controller,
 * which is the same wiring with the value handed over explicitly.
 */
export function EnumInput({
  field,
  name,
  disabled,
}: FieldInputProps<EnumField>): React.ReactElement {
  const { control } = useFormContext()

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) => (
        <Select
          disabled={wiring.disabled}
          items={field.options.map((option) => ({ value: option.value, label: option.label }))}
          value={typeof wiring.value === 'string' ? wiring.value : null}
          onValueChange={(value) => wiring.onChange(value)}
        >
          <SelectTrigger onBlur={wiring.onBlur}>
            <SelectValue placeholder="Select…" />
          </SelectTrigger>
          <SelectPopup>
            {field.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      )}
    />
  )
}
