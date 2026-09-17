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
import { Controller, useFormContext } from 'react-hook-form'
import type { OptionsInputVariant } from '@backlit/contract'
import {
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '@backlit/shadcn-design-system'

import { useLookup, useLookupArgs } from '../hooks.ts'

/**
 * Edits a field as a closed list over its lookup ([[0154]]): the options
 * input variant. The list holds every record the lookup answers with; each
 * shows its `label` field, and taking one writes its `value` field through
 * the form's controller.
 *
 * The lookup's args are read off the form beside the input. The list is
 * asked at mount once every arg holds a value, and again when one changes —
 * at which point the held value is cleared at once, since it belongs to the
 * old list. The mount run clears nothing: an edit form's initial value is
 * not stale.
 *
 * For now `many` cardinality renders as this single select too, the way the
 * static enum does, until a multi-select control exists.
 */
export function LookupOptionsInput({
  name,
  variant,
  disabled,
}: {
  name: string
  variant: OptionsInputVariant
  disabled: boolean
}): React.ReactElement {
  const { control, setValue } = useFormContext()
  const args = useLookupArgs(name, variant.lookup)
  const lookup = useLookup(variant.lookup, '', { args, enabled: args !== undefined })

  /*
   * Whether the held value was cleared by an arg change and nothing has been
   * picked since. The store is cleared to `undefined`, which leaves the key
   * out of the payload — but react-hook-form's controller then shows the
   * value it mounted with again, so the display holds at empty here until
   * the next pick.
   */
  const [cleared, setCleared] = useState(false)

  const argsKey = args?.join('')
  const seenRef = useRef(argsKey)
  useEffect(() => {
    if (seenRef.current === argsKey) {
      return
    }
    seenRef.current = argsKey
    setCleared(true)
    setValue(name, undefined)
  }, [argsKey, name, setValue])

  const node = lookup.data?.kind === 'success' ? lookup.data.node : undefined
  const failed = lookup.data?.kind === 'error'
  const items = (node?.data ?? []).map((record) => ({
    value: String(record[variant.value] ?? ''),
    label: String(record[variant.label] ?? ''),
  }))

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) => (
        <Select
          disabled={wiring.disabled || args === undefined}
          items={items}
          value={!cleared && typeof wiring.value === 'string' ? wiring.value : null}
          onValueChange={(value) => {
            setCleared(false)
            wiring.onChange(value)
          }}
        >
          <SelectTrigger onBlur={wiring.onBlur}>
            <SelectValue
              placeholder={
                failed ? 'Options could not be loaded.' : lookup.isFetching ? 'Loading…' : 'Select…'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {items.map((option) => (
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
