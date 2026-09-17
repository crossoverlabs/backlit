/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxItem,
  ComboboxList,
  ComboboxContent,
  ComboboxValue,
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '@backlit/shadcn-design-system'
import type { FilterOption, SelectFilter } from '@backlit/contract'

import type { FilterControlProps } from '../types.ts'

/**
 * Edits a `select` filter with many cardinality: a combobox whose chosen
 * options sit as chips in the control. Each pick reports the full set of
 * option values; clearing the last chip reports the empty set, which removes
 * the filter's key.
 */
function ManySelect({
  filter,
  value,
  onValueChange,
}: FilterControlProps<SelectFilter>): React.ReactElement {
  const values = Array.isArray(value) ? value : value === '' ? [] : [value]
  const chosen = filter.options.filter((option) => values.includes(option.value))

  return (
    <Combobox
      multiple
      items={filter.options}
      itemToStringLabel={(option: FilterOption) => option.label}
      isItemEqualToValue={(a: FilterOption, b: FilterOption) => a.value === b.value}
      value={chosen}
      onValueChange={(taken: FilterOption[]) => onValueChange(taken.map((option) => option.value))}
    >
      <ComboboxChips>
        <ComboboxValue>
          {(selected: FilterOption[]) => (
            <>
              {selected.map((option) => (
                <ComboboxChip key={option.value}>{option.label}</ComboboxChip>
              ))}
              <ComboboxChipsInput
                aria-label={filter.label}
                placeholder={selected.length === 0 ? filter.label : ''}
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent>
        <ComboboxList>
          {filter.options.map((option) => (
            <ComboboxItem key={option.value} value={option}>
              {option.label}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

/**
 * Edits a `select` filter. One cardinality is a select over the declared
 * options; many is a combobox with chips, one per chosen option. Both report
 * raw option values, and both read "nothing chosen" as not filtering.
 *
 * The filter's label is the placeholder and the accessible name. A bar with
 * one filter draws on one line and puts no label above the control, so a
 * control that rested on the word "All" would say what it holds and never what
 * it filters.
 */
export function SelectFilterControl(props: FilterControlProps<SelectFilter>): React.ReactElement {
  if (props.filter.cardinality === 'many') {
    return <ManySelect {...props} />
  }

  const { filter, value, onValueChange } = props
  const single = Array.isArray(value) ? (value[0] ?? '') : value

  return (
    <Select
      items={filter.options.map(({ value: option, label }) => ({ value: option, label }))}
      value={single === '' ? null : single}
      onValueChange={(next) => onValueChange(typeof next === 'string' ? next : '')}
    >
      <SelectTrigger className="w-full" aria-label={filter.label}>
        <SelectValue placeholder={filter.label} />
      </SelectTrigger>
      <SelectContent>
        {filter.options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
