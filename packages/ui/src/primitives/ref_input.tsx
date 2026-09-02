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
import { PlusIcon } from 'lucide-react'
import { Controller, useFormContext } from 'react-hook-form'
import type { Field, FieldRole, LinkTarget, LookupTarget, RefField } from '@backlit/contract'
import {
  Button,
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
import { useBacklit, useFormInitial } from '../context.ts'
import { isSelectedOption } from '../utils.ts'
import { FieldValue } from './field_value.tsx'
import type { FieldInputProps, SelectedOption } from '../types.ts'

/** One record a lookup answered with, keyed by its declared field names. */
type LookupRecord = Record<string, unknown>

const warnedRefs = new Set<string>()

/**
 * The one line a record reads as when the input is closed or chipped: the
 * ref's own display key when the lookup serves it, the lookup's first
 * declared field otherwise.
 */
function lineOf(record: LookupRecord, field: RefField, fields: Field[]): string {
  const name = field.display.name
  const key = record[name] !== undefined ? name : (fields[0]?.name ?? '')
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
 * One row of the popup: the record read through every field the lookup
 * declares, each drawn by its selected role and kind. The same components a
 * table cell uses can therefore draw an avatar or badge in a picker. The
 * first field leads, and the rest read as supporting detail.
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
 * The popup's closing entry when the variant carries `create` ([[0128]]):
 * the way to the record the picker could not find. It closes the popup and
 * navigates the complete target — ordinarily into a dialog over the form
 * being filled. Nothing comes back through here: the created record
 * arrives when the lookup refetches after the dialog closes.
 */
function CreateEntry({
  target,
  onNavigate,
}: {
  target: LinkTarget
  onNavigate: () => void
}): React.ReactElement {
  const { navigate, icons } = useBacklit()
  const Icon = target.icon === undefined ? PlusIcon : (icons[target.icon] ?? PlusIcon)
  const args = (target.args ?? []).map(String)

  return (
    <div className="border-t p-1">
      <Button
        className="w-full justify-start font-normal"
        size="sm"
        variant="ghost"
        onClick={() => {
          onNavigate()
          navigate({
            resource: target.resource,
            view: target.view,
            ...(args.length > 0 && { args }),
            ...(target.mode !== undefined && { mode: target.mode }),
          })
        }}
      >
        <Icon className="size-4" />
        {target.text}
      </Button>
    </div>
  )
}

/**
 * Edits a `ref` field through a picker over its lookup ([[0099]]). The variant
 * carries the lookup's address and its identity; typing asks the lookup, rows
 * render every field the lookup declares, and taking a record writes its
 * identity value — the input's value through the form's controller, the way
 * typing there would.
 *
 * The picker trades in selected options — the `{ value, label }` pair a
 * native select's option has always carried. A form's initial pair arrives
 * through the form's initial context (its value half already seeded the
 * form's state before the form existed), and every taken record becomes one.
 * At cardinality one the option's label is the closed input's text; at many
 * the options show as chips and the value is the array of their values.
 */
export function RefInput({ field, name, disabled }: FieldInputProps<RefField>): React.ReactNode {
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

  return <RefPicker field={field} name={name} variant={variant} disabled={disabled} />
}

/**
 * The picker itself, split from `RefInput` so the hooks below only run once
 * a lookup variant is known to exist.
 */
function RefPicker({
  field,
  name,
  variant,
  disabled,
}: {
  field: RefField
  name: string
  variant: LookupTarget
  disabled: boolean
}): React.ReactElement {
  const { control } = useFormContext()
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
  const displayFields = node?.fields ?? []

  /** The option a taken record becomes: the identity's value, the display line. */
  const optionOf = (record: LookupRecord): SelectedOption => ({
    value: record[variant.identity],
    label: lineOf(record, field, displayFields),
  })

  /**
   * The list holds records and the value holds options, so the primitive is
   * told how the two match: a record is the selected one when its identity
   * value equals the option's value.
   */
  const matches = (item: unknown, value: unknown) =>
    isSelectedOption(value) && (item as LookupRecord)[variant.identity] === value.value

  /** Labels either currency: an option by its label, a record by its line. */
  const labelOf = (candidate: unknown) =>
    isSelectedOption(candidate)
      ? candidate.label
      : lineOf(candidate as LookupRecord, field, displayFields)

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
          <ComboboxItem key={String(record[variant.identity])} value={record}>
            <RecordRow record={record} fields={displayFields} roles={node?.roles ?? {}} />
          </ComboboxItem>
        )}
      </ComboboxList>
      {variant.create !== undefined ? (
        <CreateEntry target={variant.create} onNavigate={() => setOpen(false)} />
      ) : null}
    </ComboboxPopup>
  )

  if (many) {
    return (
      <Controller
        control={control}
        name={name}
        disabled={disabled}
        render={({ field: wiring }) => (
          <Combobox
            multiple
            disabled={wiring.disabled}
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
      disabled={disabled}
      render={({ field: wiring }) => {
        const holding = wiring.value !== undefined && wiring.value !== null && chosen.length === 0
        const placeholder =
          holding && (typeof wiring.value === 'string' || typeof wiring.value === 'number')
            ? String(wiring.value)
            : 'Search…'

        return (
          <Combobox
            disabled={wiring.disabled}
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
            }}
          >
            <ComboboxInput
              onBlur={wiring.onBlur}
              // A seeded label fills the input, and typing into it must
              // replace rather than append — selecting on focus is how a
              // native select-like combobox makes the label give way.
              onFocus={(event) => event.currentTarget.select()}
              placeholder={placeholder}
              showClear
            />
            {popup}
          </Combobox>
        )
      }}
    />
  )
}
