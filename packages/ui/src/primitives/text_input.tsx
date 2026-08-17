/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useState } from 'react'
import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { LookupTarget, TextDisplayVariant, TextField } from '@backlit/contract'
import {
  Autocomplete,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
  AutocompleteStatus,
  Input,
  Textarea,
} from '@backlit/design-system'

import { useLookup } from '../hooks.ts'
import type { FieldInputProps } from '../types.ts'

/**
 * The input type each text display variant edits with. The variant is a statement about
 * the value — this is only which keyboard and browser affordances fit it, so
 * the value. An unlisted variant falls back to a plain text input.
 */
const INPUT_TYPES: Partial<Record<Extract<TextDisplayVariant, string>, string>> = {
  email: 'email',
  url: 'url',
  phone: 'tel',
}

/** The input type for a field's variant; a link or unlisted variant edits as plain text. */
function inputTypeOf(field: TextField): string {
  const variant = field.displayVariant
  return (typeof variant === 'string' && INPUT_TYPES[variant]) || 'text'
}

/**
 * Edits a `text` field. The `inputVariant` decides the control — a single line
 * by default, a textarea when the field said so, and a lookup-assisted input
 * when the variant is a lookup target ([[0099]]). The display variant picks the input
 * type, so an email field gets the email keyboard on a phone.
 *
 * The plain controls are uncontrolled: they register their path with the
 * form, the form's initial values seed them, and the DOM owns them from then
 * on. The lookup-assisted one goes through the form's controller instead —
 * its text is also the lookup search query, so the value is handed over
 * explicitly, the same trade the enum's select makes.
 */
export function TextInput({ field, name }: FieldInputProps<TextField>): React.ReactElement {
  const { register } = useFormContext()

  if (typeof field.inputVariant === 'object') {
    return <TextLookupInput field={field} name={name} variant={field.inputVariant} />
  }

  if (field.inputVariant === 'textarea') {
    return <Textarea {...register(name)} />
  }

  return (
    <Input
      type={inputTypeOf(field)}
      {...register(name)}
    />
  )
}

/**
 * The lookup-assisted text input: the text stays the value — a person may
 * type past the suggestions and submit what they typed — and taking a record
 * writes what the pick composes into this input and the fills onto their
 * sibling inputs, the way typing there would. The postcode filling city and
 * state is the shape this exists for.
 */
function TextLookupInput({
  field,
  name,
  variant,
}: {
  field: TextField
  name: string
  variant: LookupTarget
}): React.ReactElement {
  const { control, setValue } = useFormContext()
  const [open, setOpen] = useState(false)

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: wiring }) => {
        const text = typeof wiring.value === 'string' ? wiring.value : ''
        return (
          <TextLookupFlow
            field={field}
            variant={variant}
            open={open}
            onOpenChange={setOpen}
            text={text}
            onTextChange={(value) => wiring.onChange(value)}
            onBlur={wiring.onBlur}
            onTake={(record) => {
              wiring.onChange(String(record.picked))
              for (const [recordKey, inputName] of Object.entries(variant.fill ?? {})) {
                setValue(inputName, record.raw[recordKey], { shouldDirty: true })
              }
            }}
          />
        )
      }}
    />
  )
}

/**
 * The fetching half, split out so the lookup only runs under an open popup.
 * `picked` travels precomputed beside each raw record because the take
 * handler needs both: the pick becomes this input's text, the raw record
 * supplies the fills.
 */
function TextLookupFlow({
  field,
  variant,
  open,
  onOpenChange,
  text,
  onTextChange,
  onBlur,
  onTake,
}: {
  field: TextField
  variant: LookupTarget
  open: boolean
  onOpenChange: (open: boolean) => void
  text: string
  onTextChange: (value: string) => void
  onBlur: () => void
  onTake: (taken: { picked: unknown; raw: Record<string, unknown> }) => void
}): React.ReactElement {
  const lookup = useLookup(variant, text, { enabled: open })

  // The response as it came ([[0107]]): records render from a success
  // response's node, and an error response renders inline, where the
  // options would be.
  const node = lookup.data?.kind === 'success' ? lookup.data.node : undefined
  const failed = lookup.data?.kind === 'error'
  const records = node?.data ?? []

  const displayFields = variant.display
    .map((wanted) => node?.fields.find((candidate) => candidate.name === wanted))
    .filter((found): found is NonNullable<typeof found> => found !== undefined)

  const pickOf = (record: Record<string, unknown>) => record[variant.pick]

  return (
    <Autocomplete
      items={records}
      filter={null}
      open={open}
      onOpenChange={onOpenChange}
      value={text}
      onValueChange={onTextChange}
      itemToStringValue={(record) => String(pickOf(record as Record<string, unknown>) ?? '')}
    >
      <AutocompleteInput
        type={inputTypeOf(field)}
        onBlur={onBlur}
      />
      <AutocompletePopup>
        <AutocompleteStatus>
          {failed ? 'Options could not be loaded.' : lookup.isFetching ? 'Searching…' : null}
        </AutocompleteStatus>
        <AutocompleteEmpty>{failed ? null : 'No matches.'}</AutocompleteEmpty>
        <AutocompleteList>
          {(record: Record<string, unknown>) => (
            <AutocompleteItem
              key={String(pickOf(record) ?? '')}
              value={record}
              onClick={() => onTake({ picked: pickOf(record), raw: record })}
            >
              <span className="flex w-full items-baseline gap-2">
                {displayFields.map((displayField, index) => (
                  <span
                    key={displayField.name}
                    className={
                      index === 0
                        ? 'truncate font-medium'
                        : 'truncate text-muted-foreground text-xs'
                    }
                  >
                    {String(record[displayField.name] ?? '')}
                  </span>
                ))}
              </span>
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompletePopup>
    </Autocomplete>
  )
}
