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
import type { SegmentsNode, Tone } from '@backlit/contract'
import { Badge, SegmentedControl, SegmentedControlItem } from '@backlit/shadcn-design-system'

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
  tone: Tone | undefined
}

/**
 * Maps the meaning a count declares to the badge style that shows it, the way
 * an enum display maps an option's. A count that declares none falls through
 * to the plain secondary badge.
 */
const TONE_VARIANT = {
  neutral: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
} as const satisfies Record<Tone, string>

/**
 * The count of the "All" segment: the one the node names, else the sum of
 * the option counts the node carries, else none. A node with no counts at
 * all draws no numbers anywhere.
 */
function allCountOf(node: SegmentsNode): number | undefined {
  const counts = node.counts

  if (counts === undefined) {
    return undefined
  }

  if (counts[ALL] !== undefined) {
    return counts[ALL]
  }

  const known = node.filter.options
    .map((option) => counts[option.value])
    .filter((count): count is number => typeof count === 'number')

  return known.length > 0 ? known.reduce((sum, count) => sum + count, 0) : undefined
}

/** The row: "All" first, then the options in declared order, labels overridden where the node says. */
function segmentsOf(node: SegmentsNode): Segment[] {
  return [
    {
      value: ALL,
      label: node.labels?.[ALL] ?? 'All',
      count: allCountOf(node),
      tone: node.tones?.[ALL],
    },
    ...node.filter.options.map((option) => ({
      value: option.value,
      label: node.labels?.[option.value] ?? option.label,
      count: node.counts?.[option.value],
      tone: node.tones?.[option.value],
    })),
  ]
}

/**
 * Renders a `segments` node ([[0168]]): one select filter as a row of
 * segments, one of them current. It is the bar's state path with a different
 * control: the node registers as a state control the way the bar does, the
 * current value is read off the URL under the node's keyword, and a press
 * writes through the synchronizer, so the dependent resets of its boundary
 * fold in ([[0126]]). "All" is the empty value: pressing it removes the key.
 *
 * The control is a segmented control, not a toggle group. A segment reports
 * that it is the current one of the set, with `aria-current`, which is what
 * this is. A toggle button reports on or off, which it is not. The row can
 * never be empty, because "All" is a segment of its own, so nothing has to
 * answer for no value.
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

  const write = (next: string) => {
    if (next === current) {
      return
    }

    synchronizer.write(
      node,
      setStateValue(search, node.keyword, node.zone, filter.name, next === ALL ? '' : next),
      dialog
    )
  }

  return (
    <div data-slot="segments">
      {/* The `line` variant sets its own metrics, so no size is given here. */}
      <SegmentedControl
        aria-label={filter.label}
        onValueChange={write}
        value={current}
        variant="line"
      >
        {segments.map((segment) => (
          <SegmentedControlItem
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
              <Badge
                variant={segment.tone === undefined ? 'secondary' : TONE_VARIANT[segment.tone]}
                data-slot="segment-count"
              >
                {numbers.format(segment.count)}
              </Badge>
            ) : null}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  )
}
