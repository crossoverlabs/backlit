/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'
import type { SegmentsNode } from '@backlit/contract'
import { ToggleGroup, ToggleGroupItem } from '@backlit/design-system'

import { useBacklit, useDialogIndex } from '../context.ts'
import { useSearchParams, useStateControl } from '../hooks.ts'
import { setStateValue, stateValueOf } from '../search_state.ts'

/** The reserved key of the empty segment ([[0168]]). */
const ALL = 'all'

/** One button of the row: the value it writes, and what it shows. */
type Segment = {
  value: string
  label: string
  count: number | undefined
}

/**
 * The count of the "All" segment: the one the node names, else the sum of
 * the option counts the node carries, else none. A node with no counts at
 * all draws no numbers anywhere.
 */
function allCountOf(node: SegmentsNode): number | undefined {
  if (node.counts === undefined) {
    return undefined
  }

  if (node.counts[ALL] !== undefined) {
    return node.counts[ALL]
  }

  const known = node.filter.options
    .map((option) => node.counts![option.value])
    .filter((count): count is number => typeof count === 'number')

  return known.length > 0 ? known.reduce((sum, count) => sum + count, 0) : undefined
}

/** The row: "All" first, then the options in declared order, labels overridden where the node says. */
function segmentsOf(node: SegmentsNode): Segment[] {
  return [
    { value: ALL, label: node.labels?.[ALL] ?? 'All', count: allCountOf(node) },
    ...node.filter.options.map((option) => ({
      value: option.value,
      label: node.labels?.[option.value] ?? option.label,
      count: node.counts?.[option.value],
    })),
  ]
}

/**
 * Renders a `segments` node ([[0168]]): one select filter as a row of
 * buttons, one pressed. It is the bar's state path with a different
 * control: the node registers as a state control the way the bar does, the
 * pressed value is read off the URL under the node's keyword, and a press
 * writes through the synchronizer, so the dependent resets of its boundary
 * fold in ([[0126]]). "All" is the empty value: pressing it removes the key.
 */
export function SegmentsBlock({ node }: { node: SegmentsNode }): React.ReactElement {
  const { synchronizer, locale } = useBacklit()
  const search = useSearchParams()
  const dialog = useDialogIndex()
  useStateControl(node)

  const { filter } = node
  const held = stateValueOf(search, node.keyword, node.zone, filter.name)
  const current = typeof held === 'string' && held !== '' ? held : ALL
  const segments = useMemo(() => segmentsOf(node), [node])
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale])

  const write = (value: unknown[]) => {
    const [next] = value
    if (typeof next !== 'string' || next === current) {
      return
    }

    synchronizer.write(
      node,
      setStateValue(search, node.keyword, node.zone, filter.name, next === ALL ? '' : next),
      dialog
    )
  }

  return (
    <div className="flex flex-wrap px-5 py-3" data-slot="segments">
      <ToggleGroup
        aria-label={filter.label}
        className="flex-wrap"
        onValueChange={write}
        size="sm"
        value={[current]}
        variant="outline"
      >
        {segments.map((segment) => (
          <ToggleGroupItem
            key={segment.value}
            aria-label={
              segment.count === undefined
                ? undefined
                : `${segment.label}, ${numbers.format(segment.count)}`
            }
            value={segment.value}
          >
            {segment.label}
            {segment.count !== undefined ? (
              <span className="text-muted-foreground tabular-nums" data-slot="segment-count">
                {numbers.format(segment.count)}
              </span>
            ) : null}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
