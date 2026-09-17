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

import {
  Button,
  Icon,
  Label,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@backlit/shadcn-design-system'
import type { Filter, FiltersNode, SearchParams } from '@backlit/contract'

import { useBacklit, useDialogIndex } from '../context.ts'
import type { FilterControlComponent } from '../types.ts'
import { useSearchParams, useStateControl } from '../hooks.ts'
import { holdsNothing, setStateValue, stateValueOf } from '../search_state.ts'
import { omitKeys } from '../utils.ts'

/** Reads one filter's value out of the node's keyword group ([[0124]]). */
function valueOf(search: SearchParams, node: FiltersNode, name: string): string | string[] {
  return stateValueOf(search, node.keyword, node.zone, name)
}

/** Writes one filter's value into the node's keyword group ([[0124]]). */
function setValue(
  search: SearchParams,
  node: FiltersNode,
  name: string,
  value: string | string[]
): SearchParams {
  return setStateValue(search, node.keyword, node.zone, name, value)
}

/**
 * The inline form of a bar with one filter. The control shows the URL's
 * value and writes straight back: one click is a commit for the kinds that
 * change by one click, and typed text commits on Enter and on blur.
 */
function InlineFilter({ node, filter }: { node: FiltersNode; filter: Filter }): React.ReactElement {
  const { synchronizer, primitives } = useBacklit()
  const search = useSearchParams()
  const dialog = useDialogIndex()
  const registry = primitives as Record<string, FilterControlComponent | undefined>
  const Control = registry[`${filter.kind}Filter`] ?? registry.fallbackFilter
  const urlValue = valueOf(search, node, filter.name)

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

  // The synchronizer folds the dependent resets of this boundary into the
  // same write ([[0126]]), so the change and the reset are one history
  // entry.
  const write = (value: string | string[]) =>
    synchronizer.write(node, setValue(search, node, filter.name, value), dialog)

  // One filter draws on one line. A label stacked above it would make the bar
  // two rows tall for a single control, and the control already carries its
  // own name: a text box takes the label as its placeholder, and every other
  // kind rests on a placeholder of its own.
  return (
    <div className="w-64 max-w-full min-w-0">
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
          <Icon name="close" />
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
  const { synchronizer } = useBacklit()
  const search = useSearchParams()
  const dialog = useDialogIndex()

  const activeCount = node.filters.filter(
    (filter) => !holdsNothing(valueOf(search, node, filter.name))
  ).length

  // The draft exists only while the popup is open; `null` is closed.
  const [draft, setDraft] = useState<Record<string, string | string[]> | null>(null)

  const seedDraft = () => {
    const seeded: Record<string, string | string[]> = {}

    for (const filter of node.filters) {
      const value = valueOf(search, node, filter.name)
      if (!holdsNothing(value)) {
        seeded[filter.name] = value
      }
    }

    return seeded
  }

  const apply = () => {
    let next = search

    for (const filter of node.filters) {
      next = setValue(next, node, filter.name, draft?.[filter.name] ?? '')
    }

    // The synchronizer folds the dependent resets of this boundary into
    // the same write ([[0126]]), so the changes and the reset are one
    // history entry.
    synchronizer.write(node, next, dialog)
  }

  const rows = draft === null ? [] : node.filters.filter((filter) => filter.name in draft)
  const remaining = draft === null ? [] : node.filters.filter((filter) => !(filter.name in draft))

  return (
    <div>
      <Popover onOpenChange={(open) => setDraft(open ? seedDraft() : null)}>
        <PopoverTrigger render={<Button variant="outline" size="sm" />}>
          <Icon name="filter" className="size-4" />
          Filters
          {activeCount > 0 ? ` (${activeCount})` : ''}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80">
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
                  onRemove={() => setDraft((current) => omitKeys(current ?? {}, filter.name))}
                />
              ))
            )}

            <div className="flex items-center justify-between gap-2 border-t pt-3">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="ghost" size="sm" disabled={remaining.length === 0} />}
                >
                  <Icon name="add" className="size-4" />
                  Add filter
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {remaining.map((filter) => (
                    <DropdownMenuItem
                      key={filter.name}
                      onClick={() => setDraft((current) => ({ ...current, [filter.name]: '' }))}
                    >
                      {filter.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <PopoverClose render={<Button size="sm" />} onClick={apply}>
                Apply
              </PopoverClose>
            </div>
          </div>
        </PopoverContent>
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
  // The bar registers once for all its controls: the node is the control
  // the synchronizer knows, whichever form draws it ([[0126]]).
  useStateControl(node)

  const [first] = node.filters

  if (first !== undefined && node.filters.length === 1) {
    return <InlineFilter node={node} filter={first} />
  }

  return <FiltersPopup node={node} />
}
