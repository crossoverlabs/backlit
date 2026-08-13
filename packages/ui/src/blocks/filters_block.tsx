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
import { FunnelIcon, PlusIcon, XIcon } from 'lucide-react'

import {
  Button,
  Label,
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
  Popover,
  PopoverClose,
  PopoverPopup,
  PopoverTrigger,
} from '@backlit/design-system'
import type { Filter, FiltersNode, SearchParams } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { useSearchParams } from '../hooks.ts'
import type { FilterControlComponent } from '../types.ts'

/**
 * Reads one filter's value: `search[zone][name]`, or `search[name]` for the
 * root. An absent value reads as an empty string. An array passes whole —
 * a many control edits the set.
 */
function valueOf(search: SearchParams, zone: string | undefined, name: string): string | string[] {
  const group = zone === undefined ? search : search[zone]
  const value = typeof group === 'object' && !Array.isArray(group) ? group[name] : undefined

  return typeof value === 'string' || Array.isArray(value) ? value : ''
}

/** Whether a value filters nothing: an empty string, or an empty set. */
function holdsNothing(value: string | string[]): boolean {
  return value === '' || (Array.isArray(value) && value.length === 0)
}

/**
 * Writes one filter's value: `search[zone][name] = value`, or
 * `search[name] = value` for the root. A value that filters nothing removes
 * the key, and a zone group left empty is removed whole. Everything else in
 * the state stays as it is.
 */
function setValue(
  search: SearchParams,
  zone: string | undefined,
  name: string,
  value: string | string[]
): SearchParams {
  if (zone === undefined) {
    const { [name]: removed, ...rest } = search
    return holdsNothing(value) ? rest : { ...rest, [name]: value }
  }

  const current = search[zone]
  const { [name]: removed, ...group } =
    typeof current === 'object' && !Array.isArray(current) ? current : {}

  if (!holdsNothing(value)) {
    group[name] = value
  }

  const { [zone]: removedGroup, ...rest } = search
  return Object.keys(group).length === 0 ? rest : { ...rest, [zone]: group }
}

/**
 * The inline form of a bar with one filter. The control shows the URL's
 * value and writes straight back: one click is a commit for the kinds that
 * change by one click, and typed text commits on Enter and on blur.
 */
function InlineFilter({ node, filter }: { node: FiltersNode; filter: Filter }): React.ReactElement {
  const { searchParams, primitives } = useBacklit()
  const search = useSearchParams()
  const registry = primitives as Record<string, FilterControlComponent | undefined>
  const Control = registry[`${filter.kind}Filter`] ?? registry.fallbackFilter
  const urlValue = valueOf(search, node.zone, filter.name)

  // Typed text needs somewhere to sit between keystroke and commit; the URL
  // stays the store for everything committed. When the URL value changes —
  // the back button, a write from elsewhere — the draft resets to it, with
  // the render-phase adjustment React documents for derived resets.
  const [draft, setDraft] = useState(urlValue)
  const [lastUrlValue, setLastUrlValue] = useState(urlValue)

  if (lastUrlValue !== urlValue) {
    setLastUrlValue(urlValue)
    setDraft(urlValue)
  }

  const write = (value: string | string[]) =>
    searchParams.write(setValue(search, node.zone, filter.name, value))

  return (
    <div className="w-64 max-w-full">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Label className="text-muted-foreground text-xs">{filter.label}</Label>
        {Control === undefined ? null : filter.kind === 'text' ? (
          <Control
            filter={filter}
            value={draft}
            onValueChange={setDraft}
            onCommit={() => write(draft)}
          />
        ) : (
          <Control filter={filter} value={urlValue} onValueChange={write} />
        )}
      </div>
    </div>
  )
}

/** One row of the popup: the label, the remove button, and the control. */
function PopupRow({
  filter,
  value,
  onValueChange,
  onRemove,
}: {
  filter: Filter
  value: string | string[]
  onValueChange: (next: string | string[]) => void
  onRemove: () => void
}): React.ReactElement {
  const { primitives } = useBacklit()
  const registry = primitives as Record<string, FilterControlComponent | undefined>
  const Control = registry[`${filter.kind}Filter`] ?? registry.fallbackFilter

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-muted-foreground text-xs">{filter.label}</Label>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Remove ${filter.label}`}
          onClick={onRemove}
        >
          <XIcon />
        </Button>
      </div>
      {Control === undefined ? null : (
        <Control filter={filter} value={value} onValueChange={onValueChange} />
      )}
    </div>
  )
}

/**
 * The collapsed form of a bar with several filters: one trigger button
 * counting the filters the URL holds values for, and a popup over a draft.
 *
 * The popup opens pre-filled with the active filters. `Add filter` offers
 * the rest; each added one becomes a row with a remove button. Nothing
 * writes until Apply: the draft is this component's own state, and Apply
 * writes every declared filter — set, changed, or removed — and closes.
 */
function FiltersPopup({ node }: { node: FiltersNode }): React.ReactElement {
  const { searchParams } = useBacklit()
  const search = useSearchParams()

  const activeCount = node.filters.filter(
    (filter) => !holdsNothing(valueOf(search, node.zone, filter.name))
  ).length

  // The draft exists only while the popup is open; `null` is closed.
  const [draft, setDraft] = useState<Record<string, string | string[]> | null>(null)

  const seedDraft = () => {
    const seeded: Record<string, string | string[]> = {}

    for (const filter of node.filters) {
      const value = valueOf(search, node.zone, filter.name)
      if (!holdsNothing(value)) {
        seeded[filter.name] = value
      }
    }

    return seeded
  }

  const apply = () => {
    let next = search

    for (const filter of node.filters) {
      next = setValue(next, node.zone, filter.name, draft?.[filter.name] ?? '')
    }

    searchParams.write(next)
  }

  const rows = draft === null ? [] : node.filters.filter((filter) => filter.name in draft)
  const remaining = draft === null ? [] : node.filters.filter((filter) => !(filter.name in draft))

  return (
    <div>
      <Popover onOpenChange={(open) => setDraft(open ? seedDraft() : null)}>
        <PopoverTrigger render={<Button variant="outline" size="sm" />}>
          <FunnelIcon className="size-4" />
          Filters
          {activeCount > 0 ? ` (${activeCount})` : ''}
        </PopoverTrigger>
        <PopoverPopup align="start" className="w-80">
          <div className="flex flex-col gap-4">
            {rows.length === 0 ? (
              <p className="text-muted-foreground text-sm">No filters applied.</p>
            ) : (
              rows.map((filter) => (
                <PopupRow
                  key={filter.name}
                  filter={filter}
                  value={draft?.[filter.name] ?? ''}
                  onValueChange={(next) =>
                    setDraft((current) => ({ ...current, [filter.name]: next }))
                  }
                  onRemove={() =>
                    setDraft((current) => {
                      const { [filter.name]: removed, ...rest } = current ?? {}
                      return rest
                    })
                  }
                />
              ))
            )}

            <div className="flex items-center justify-between gap-2 border-t pt-3">
              <Menu>
                <MenuTrigger
                  render={<Button variant="ghost" size="sm" disabled={remaining.length === 0} />}
                >
                  <PlusIcon className="size-4" />
                  Add filter
                </MenuTrigger>
                <MenuPopup align="start">
                  {remaining.map((filter) => (
                    <MenuItem
                      key={filter.name}
                      onClick={() => setDraft((current) => ({ ...current, [filter.name]: '' }))}
                    >
                      {filter.label}
                    </MenuItem>
                  ))}
                </MenuPopup>
              </Menu>
              <PopoverClose render={<Button size="sm" />} onClick={apply}>
                Apply
              </PopoverClose>
            </div>
          </div>
        </PopoverPopup>
      </Popover>
    </div>
  )
}

/**
 * Renders a `filters` node.
 *
 * A bar declaring exactly one filter draws that control inline — one control
 * needs no ceremony. A bar declaring more collapses behind the filters
 * button. The threshold is a rule, not a measurement: the same payload draws
 * the same everywhere, rather than switching forms with the viewport.
 *
 * The node carries declarations and its address, never values ([[0023]]):
 * the URL is the source of filter state, read and written through the
 * host's search params adapter, in this bar's own namespace only. Each
 * kind's control comes from the primitives registry, under `<kind>Filter`.
 */
export function FiltersBlock({ node }: { node: FiltersNode }): React.ReactElement | null {
  const [first] = node.filters

  if (first !== undefined && node.filters.length === 1) {
    return <InlineFilter node={node} filter={first} />
  }

  return <FiltersPopup node={node} />
}
