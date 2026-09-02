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
import type { DateField } from '@backlit/contract'
import { Input } from '@backlit/design-system'

import type { FieldInputProps } from '../types.ts'

/** Edits an ISO date with a native picker, or with a plain input when requested. */
export function DateInput({
  field,
  name,
  disabled,
}: FieldInputProps<DateField>): React.ReactElement {
  const { control } = useFormContext()

  if (field.inputVariant !== 'picker') {
    return (
      <Controller
        control={control}
        name={name}
        disabled={disabled}
        render={({ field: wiring }) => (
          <Input
            disabled={wiring.disabled}
            name={wiring.name}
            onBlur={wiring.onBlur}
            onChange={(event) => wiring.onChange(event.target.value)}
            ref={wiring.ref}
            type="text"
            value={typeof wiring.value === 'string' ? wiring.value : ''}
          />
        )}
      />
    )
  }

  const type =
    field.displayVariant === 'date'
      ? 'date'
      : field.displayVariant === 'time'
        ? 'time'
        : 'datetime-local'

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) => {
        const date = typeof wiring.value === 'string' ? new Date(wiring.value) : undefined
        const valid = date !== undefined && !Number.isNaN(date.getTime())
        const value = !valid
          ? ''
          : type === 'date'
            ? date.toISOString().slice(0, 10)
            : type === 'time'
              ? date.toISOString().slice(11, 16)
              : date.toISOString().slice(0, 16)

        return (
          <Input
            disabled={wiring.disabled}
            name={wiring.name}
            onBlur={wiring.onBlur}
            onChange={(event) => {
              const next = event.target.value
              if (next === '') {
                wiring.onChange(null)
                return
              }

              if (type === 'time') {
                const current = valid ? date : new Date()
                const [hours = 0, minutes = 0] = next.split(':').map(Number)
                current.setUTCHours(hours, minutes, 0, 0)
                wiring.onChange(current.toISOString())
                return
              }

              const parsed = new Date(type === 'date' ? `${next}T00:00:00.000Z` : `${next}Z`)
              wiring.onChange(parsed.toISOString())
            }}
            ref={wiring.ref}
            type={type}
            value={value}
          />
        )
      }}
    />
  )
}
