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
import {
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '@backlit/shadcn-design-system'

import { LookupSearchInput } from './lookup_search_input.tsx'
import { LookupOptionsInput } from './lookup_options_input.tsx'
import type { FieldInputProps } from '../types.ts'

/**
 * Edits an `enum` field. With a static variant the options travel on the
 * field and the control is a select over them that never fetches. With a
 * lookup variant ([[0154]]) the options are fetched: a picker with a search
 * for the search variant, a closed list for the options variant. The static
 * options on the field then serve display alone.
 *
 * For now every static enum edits as a select: the `radio` and `checkboxes`
 * variants and `many` cardinality render as a single select until their
 * controls exist, which keeps the field editable rather than leaving a gap.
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
  const variant = field.inputVariant

  if (typeof variant === 'object' && variant.kind === 'search') {
    return (
      <LookupSearchInput
        name={name}
        variant={variant}
        cardinality={field.cardinality}
        disabled={disabled}
      />
    )
  }

  // Every object variant that is not a search is an options one.
  if (typeof variant === 'object') {
    return <LookupOptionsInput name={name} variant={variant} disabled={disabled} />
  }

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
          <SelectContent>
            {field.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  )
}
