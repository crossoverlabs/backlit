/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useState } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { Field, FieldRole, LookupTarget, RefField } from '@backlit/contract'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxStatus,
  ComboboxValue,
} from '@backlit/design-system'

import { useLookup } from '../hooks.ts'
import { useFormInitial } from '../context.ts'
import { isSelectedOption } from '../utils.ts'
import { FieldValue } from './field_value.tsx'
import type { FieldInputProps, SelectedOption } from '../types.ts'

/** One record a lookup answered with, keyed by its declared field names. */
type LookupRecord = Record<string, unknown>

const warnedRefs = new Set<string>()

/**
 * The one line a record reads as when the input is closed or chipped: the
 * ref's own display key when the lookup serves it, the first displayed field
 * otherwise.
 */
function lineOf(record: LookupRecord, field: RefField, display: string[]): string {
  const name = field.display.name
  const key = record[name] !== undefined ? name : (display[0] ?? '')
  return String(record[key] ?? '')
}

/**
 * The selected options an initial value hands the picker ([[0099]]): the
 * pair as it rode the wire, one or many by the field's cardinality. A stored
 * scalar hands over nothing — it has no display line, and shows bare as the
 * closed input's placeholder until the person picks again.
 */
function getInitialInput(value: unknown): SelectedOption[] {
  if (Array.isArray(value)) {
    return value.filter(isSelectedOption)
  }

  return isSelectedOption(value) ? [value] : []
}

/**
 * One row of the popup: the record read through the fields the variant chose to
 * display, each drawn by its selected role and kind. The same components a table
 * cell uses can therefore draw an avatar or badge in a picker. The first field
 * leads, and the rest read as supporting detail.
 */
function RecordRow({
  record,
  fields,
  roles,
}: {
  record: LookupRecord
  fields: Field[]
  roles: Partial<Record<string, FieldRole>>
}): React.ReactElement {
  return (
    <span className="flex w-full items-baseline gap-2">
      {fields.map((field, index) => (
        <span
          key={field.name}
          className={
            index === 0 ? 'truncate font-medium' : 'truncate text-muted-foreground text-xs'
          }
        >
          <FieldValue
            field={field}
            role={roles[field.name] ?? 'display'}
            value={record[field.name]}
          />
        </span>
      ))}
    </span>
  )
}

/**
 * Edits a `ref` field through a picker over its lookup ([[0099]]). The variant
 * carries the lookup's address and this input's narrowing; typing asks the
 * lookup, rows render the displayed fields, and taking a record writes what
 * the pick composes — the input's value through the form's controller, the
 * fills onto their sibling inputs, the way typing there would.
 *
 * The picker trades in selected options — the `{ value, label }` pair a
 * native select's option has always carried. A form's initial pair arrives
 * through the form's initial context (its value half already seeded the
 * form's state before the form existed), and every taken record becomes one.
 * At cardinality one the option's label is the closed input's text; at many
 * the options show as chips and the value is the array of their values.
 */
export function RefInput({ field, name }: FieldInputProps<RefField>): React.ReactNode {
  const variant = field.inputVariant

  if (variant === undefined || variant.kind !== 'lookup') {
    if (!warnedRefs.has(field.name)) {
      warnedRefs.add(field.name)
      console.warn(
        `[backlit] ref field "${field.name}" has no lookup input variant; rendering nothing.`
      )
    }
    return null
  }

  return <RefPicker field={field} name={name} variant={variant} />
}

/**
 * The picker itself, split from `RefInput` so the hooks below only run once
 * a lookup variant is known to exist.
 */
function RefPicker({
  field,
  name,
  variant,
}: {
  field: RefField
  name: string
  variant: LookupTarget
}): React.ReactElement {
  const { control, setValue } = useFormContext()
  const initial = useFormInitial()
  const [open, setOpen] = useState(false)

  /*
   * The options behind what the form holds — the form's value is each
   * option's value half, and the combobox shows their labels. A form initial
   * that arrived as a pair seeds this directly; selections replace it.
   */
  const [chosen, setChosen] = useState<SelectedOption[]>(() => getInitialInput(initial?.[name]))

  /*
   * The closed input's text is controlled, and the primitive only writes a
   * label into it on a selection — so a seeded option's label has to start
   * here, or a hydrated form opens looking empty.
   */
  const [text, setText] = useState(() =>
    chosen[0] !== undefined && field.cardinality !== 'many' ? chosen[0].label : ''
  )

  const many = field.cardinality === 'many'
  const lookup = useLookup(variant, text, { enabled: open })

  // The response as it came ([[0107]]): records render from a success
  // response's node, and an error response renders inline, where the
  // options would be.
  const node = lookup.data?.kind === 'success' ? lookup.data.node : undefined
  const failed = lookup.data?.kind === 'error'
  const records = node?.data ?? []
  const displayFields = variant.display
    .map((wanted) => node?.fields.find((candidate) => candidate.name === wanted))
    .filter((found): found is Field => found !== undefined)

  /** The option a taken record becomes: the pick's value, the display line. */
  const optionOf = (record: LookupRecord): SelectedOption => ({
    value: record[variant.pick],
    label: lineOf(record, field, variant.display),
  })

  /** Writes the fills a taken record carries: record key to sibling input. */
  const fill = (record: LookupRecord) => {
    for (const [recordKey, inputName] of Object.entries(variant.fill ?? {})) {
      setValue(inputName, record[recordKey], { shouldDirty: true })
    }
  }

  /**
   * The list holds records and the value holds options, so the primitive is
   * told how the two match: a record is the selected one when its picked key
   * equals the option's value.
   */
  const matches = (item: unknown, value: unknown) =>
    isSelectedOption(value) && (item as LookupRecord)[variant.pick] === value.value

  /** Labels either currency: an option by its label, a record by its line. */
  const labelOf = (candidate: unknown) =>
    isSelectedOption(candidate)
      ? candidate.label
      : lineOf(candidate as LookupRecord, field, variant.display)

  /** A taken value normalized to an option, whichever currency it arrived in. */
  const asOption = (taken: unknown): SelectedOption =>
    isSelectedOption(taken) ? taken : optionOf(taken as LookupRecord)

  const popup = (
    <ComboboxPopup>
      <ComboboxStatus>
        {failed ? 'Options could not be loaded.' : lookup.isFetching ? 'Searching…' : null}
      </ComboboxStatus>
      <ComboboxEmpty>{failed ? null : 'No matches.'}</ComboboxEmpty>
      <ComboboxList>
        {(record: LookupRecord) => (
          <ComboboxItem key={String(record[variant.pick])} value={record}>
            <RecordRow record={record} fields={displayFields} roles={node?.roles ?? {}} />
          </ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxPopup>
  )

  if (many) {
    return (
      <Controller
        control={control}
        name={name}
        render={({ field: wiring }) => (
          <Combobox
            multiple
            items={records}
            filter={null}
            open={open}
            onOpenChange={setOpen}
            inputValue={text}
            onInputValueChange={setText}
            itemToStringLabel={labelOf}
            isItemEqualToValue={matches}
            value={chosen}
            onValueChange={(taken: unknown[]) => {
              const options = taken.map(asOption)
              setChosen(options)
              wiring.onChange(options.map((option) => option.value))
            }}
          >
            <ComboboxChips>
              <ComboboxValue>
                {(selected: SelectedOption[]) => (
                  <>
                    {selected.map((option) => (
                      <ComboboxChip key={String(option.value)}>{option.label}</ComboboxChip>
                    ))}
                    <ComboboxChipsInput onBlur={wiring.onBlur} placeholder="Search…" />
                  </>
                )}
              </ComboboxValue>
            </ComboboxChips>
            {popup}
          </Combobox>
        )}
      />
    )
  }

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: wiring }) => {
        const holding = wiring.value !== undefined && wiring.value !== null && chosen.length === 0
        const placeholder =
          holding && (typeof wiring.value === 'string' || typeof wiring.value === 'number')
            ? String(wiring.value)
            : 'Search…'

        return (
          <Combobox
            items={records}
            filter={null}
            open={open}
            onOpenChange={setOpen}
            inputValue={text}
            onInputValueChange={setText}
            itemToStringLabel={labelOf}
            isItemEqualToValue={matches}
            value={chosen[0] ?? null}
            onValueChange={(taken) => {
              if (taken === null) {
                setChosen([])
                wiring.onChange(undefined)
                return
              }

              const option = asOption(taken)
              setChosen([option])
              wiring.onChange(option.value)

              // Fills read the whole record, so only a fresh take carries
              // them — a seeded option holds nothing beyond its own pair.
              if (!isSelectedOption(taken)) {
                fill(taken as LookupRecord)
              }
            }}
          >
            <ComboboxInput onBlur={wiring.onBlur} placeholder={placeholder} showClear />
            {popup}
          </Combobox>
        )
      }}
    />
  )
}
