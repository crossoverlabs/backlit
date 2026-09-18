/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import type {
  Cardinality,
  Field,
  FieldRole,
  SearchInputVariant,
  VisitTarget,
} from '@backlit/contract'
import {
  buttonVariants,
  cn,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxContent,
  ComboboxStatus,
  ComboboxValue,
  Icon,
} from '@backlit/shadcn-design-system'

import { useLookup, useLookupArgs } from '../hooks.ts'
import { useBacklit, useFormInitial } from '../context.ts'
import { isSelectedOption } from '../utils.ts'
import { FieldValue } from './field_value.tsx'
import type { SelectedOption } from '../types.ts'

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
  record: Record<string, unknown>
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
  target: VisitTarget
  onNavigate: () => void
}): React.ReactElement {
  const { link: Link, icons } = useBacklit()
  const TargetIcon = target.icon === undefined ? undefined : icons[target.icon]
  const args = (target.args ?? []).map(String)

  return (
    <div className="border-t p-1">
      {/* The entry leads to a view, so it draws as a link ([[0179]]) and takes
          the button's look through `buttonVariants`. Drawing it inside
          `Button` would give the anchor `role="button"`. The press still
          closes the popup; the address is followed by the link. */}
      <Link
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'sm' }),
          'w-full justify-start font-normal'
        )}
        resource={target.resource}
        view={target.view}
        {...(args.length > 0 && { args })}
        {...(target.mode !== undefined && { mode: target.mode })}
        {...(target.search !== undefined && { search: target.search })}
        onClick={onNavigate}
      >
        {/* The entry names its own icon, and falls back to the one for adding. */}
        {TargetIcon === undefined ? (
          <Icon name="add" className="size-4" />
        ) : (
          <TargetIcon className="size-4" />
        )}
        {target.text}
      </Link>
    </div>
  )
}

/**
 * Edits a field through a picker over its lookup ([[0099]], [[0154]]): the
 * search input variant. Typing asks the lookup, rows render every field the
 * lookup declares, and taking a record writes its `value` field — the
 * input's value through the form's controller, the way typing there would.
 * The closed input shows the record's `label` field.
 *
 * The picker trades in selected options — the `{ value, label }` pair a
 * native select's option has always carried. A form's initial pair arrives
 * through the form's initial context (its value half already seeded the
 * form's state before the form existed), and every taken record becomes one.
 * At cardinality one the option's label is the closed input's text; at many
 * the options show as chips and the value is the array of their values.
 *
 * The lookup's args are read off the form beside the input. The picker asks
 * nothing until every arg holds a value, and when one changes the input is
 * cleared at once ([[0154]]) — the mount run excepted, since an edit form's
 * initial value is not stale.
 */
export function LookupSearchInput({
  name,
  variant,
  cardinality,
  disabled,
}: {
  name: string
  variant: SearchInputVariant
  cardinality: Cardinality | undefined
  disabled: boolean
}): React.ReactElement {
  const { control, setValue } = useFormContext()
  const initial = useFormInitial()
  const [open, setOpen] = useState(false)
  const many = cardinality === 'many'

  /*
   * The store holds the value half of each option, and the combobox shows
   * the label half. The label is not in the store, so the input knows the
   * labels from two places: the pairs the form's initial values carry, read
   * on each render so that a new node brings new pairs, and the records the
   * person picked in this session. What the input shows is derived from the
   * store on each render ([[0187]]): a reset, a new node, or a pick changes
   * the store, and the label follows. A pick is listed first, so a value
   * picked again shows the label of the record as the lookup last had it.
   */
  const [picked, setPicked] = useState<SelectedOption[]>([])
  const known = [...picked, ...getInitialInput(initial?.[name])]
  const stored = useWatch({ control, name }) as unknown
  const storedValues = Array.isArray(stored)
    ? stored
    : stored === undefined || stored === null
      ? []
      : [stored]
  const chosen = storedValues.flatMap((value) => {
    const option = known.find((candidate) => candidate.value === value)
    return option === undefined ? [] : [option]
  })

  /*
   * The closed input's text is controlled: it is the search text while the
   * person types, and the chosen label otherwise. The primitive writes a
   * label into it on a selection only, so when the chosen option changes for
   * another reason, the label is written here. The write is a state
   * adjustment during the render, which React renders again at once.
   */
  const label = many ? '' : (chosen[0]?.label ?? '')
  const [text, setText] = useState(label)
  const [shownLabel, setShownLabel] = useState(label)
  if (shownLabel !== label) {
    setShownLabel(label)
    setText(label)
  }

  const args = useLookupArgs(name, variant.lookup)
  const lookup = useLookup(variant.lookup, text, { args, enabled: open && args !== undefined })

  // A change to an arg makes the held value stale, so it is cleared before
  // the answer returns. The first run is the mount, which clears nothing.
  const argsKey = args?.join('')
  const seenRef = useRef(argsKey)
  useEffect(() => {
    if (seenRef.current === argsKey) {
      return
    }
    seenRef.current = argsKey
    setValue(name, undefined)
  }, [argsKey, name, setValue])

  /** Remembers a taken option, so its label is known while it is the value. */
  const remember = (options: SelectedOption[]) =>
    setPicked((current) => [
      ...options,
      ...current.filter((held) => !options.some((option) => option.value === held.value)),
    ])

  // The response as it came ([[0107]]): records render from a success
  // response's node, and an error response renders inline, where the
  // options would be.
  const node = lookup.data?.kind === 'success' ? lookup.data.node : undefined
  const failed = lookup.data?.kind === 'error'
  const records = node?.data ?? []
  const displayFields = node?.fields ?? []

  /** The option a taken record becomes: its value field, its label field. */
  const optionOf = (record: Record<string, unknown>): SelectedOption => ({
    value: record[variant.value],
    label: String(record[variant.label] ?? ''),
  })

  /**
   * The list holds records and the value holds options, so the primitive is
   * told how the two match: a record is the selected one when its value
   * field equals the option's value.
   */
  const matches = (item: unknown, value: unknown) =>
    isSelectedOption(value) && (item as Record<string, unknown>)[variant.value] === value.value

  /** Labels either currency: an option by its label, a record by its label field. */
  const labelOf = (candidate: unknown) =>
    isSelectedOption(candidate)
      ? candidate.label
      : String((candidate as Record<string, unknown>)[variant.label] ?? '')

  /** A taken value normalized to an option, whichever currency it arrived in. */
  const asOption = (taken: unknown): SelectedOption =>
    isSelectedOption(taken) ? taken : optionOf(taken as Record<string, unknown>)

  const popup = (
    <ComboboxContent>
      <ComboboxStatus>
        {failed ? 'Options could not be loaded.' : lookup.isFetching ? 'Searching…' : null}
      </ComboboxStatus>
      <ComboboxEmpty>{failed ? null : 'No matches.'}</ComboboxEmpty>
      <ComboboxList>
        {(record: Record<string, unknown>) => (
          <ComboboxItem key={String(record[variant.value])} value={record}>
            <RecordRow record={record} fields={displayFields} roles={node?.roles ?? {}} />
          </ComboboxItem>
        )}
      </ComboboxList>
      {variant.create !== undefined ? (
        <CreateEntry target={variant.create} onNavigate={() => setOpen(false)} />
      ) : null}
    </ComboboxContent>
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
              remember(options)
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
                wiring.onChange(undefined)
                return
              }

              const option = asOption(taken)
              remember([option])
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
