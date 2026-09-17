/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Input, Slider } from '@backlit/shadcn-design-system'
import type { NumberRangeFilter } from '@backlit/contract'

import type { FilterControlProps } from '../types.ts'

/** Reads one typed side as a number, or `undefined` for an empty or bad one. */
function numberOf(text: string): number | undefined {
  if (text.trim() === '') {
    return undefined
  }

  const number = Number(text)
  return Number.isFinite(number) ? number : undefined
}

/**
 * Edits a `number-range` filter as a two-thumb slider with a number input
 * under each end ([[0170]]). The value is the range's written form,
 * `<from>..<to>` with either end open: a thumb at `min` or at `max` leaves
 * that end open, and both ends open report an empty value, so the filter's
 * key is removed rather than written. A typed value is clamped to the
 * bounds, so the control never writes what the parse drops.
 */
export function NumberRangeFilterControl({
  filter,
  value,
  onValueChange,
}: FilterControlProps<NumberRangeFilter>): React.ReactElement {
  const { min, max, step = 1 } = filter
  const sides = (typeof value === 'string' ? value : '').split('..')
  const [fromText = '', toText = ''] = sides.length === 2 ? sides : ['', '']
  const clamp = (number: number) => Math.min(Math.max(number, min), max)
  const from = fromText === '' ? min : clamp(numberOf(fromText) ?? min)
  const to = toText === '' ? max : clamp(numberOf(toText) ?? max)

  const write = (nextFrom: number, nextTo: number) => {
    const lower = nextFrom <= min ? '' : String(nextFrom)
    const upper = nextTo >= max ? '' : String(nextTo)
    onValueChange(lower === '' && upper === '' ? '' : `${lower}..${upper}`)
  }

  return (
    <div className="flex flex-col gap-3">
      <Slider
        aria-label={filter.label}
        min={min}
        max={max}
        step={step}
        value={[from, to]}
        onValueChange={(next) => {
          const [nextFrom = min, nextTo = max] = Array.isArray(next) ? next : [next]
          write(nextFrom, nextTo)
        }}
      />
      <div className="flex items-center gap-2">
        <Input
          type="number"
          aria-label={`${filter.label} from`}
          className="min-w-0 flex-1"
          min={min}
          max={max}
          step={step}
          placeholder={String(min)}
          value={fromText}
          onChange={(event) => {
            const typed = numberOf(event.target.value)
            write(typed === undefined ? min : clamp(typed), to)
          }}
        />
        <span className="shrink-0 text-muted-foreground">–</span>
        <Input
          type="number"
          aria-label={`${filter.label} to`}
          className="min-w-0 flex-1"
          min={min}
          max={max}
          step={step}
          placeholder={String(max)}
          value={toText}
          onChange={(event) => {
            const typed = numberOf(event.target.value)
            write(from, typed === undefined ? max : clamp(typed))
          }}
        />
      </div>
    </div>
  )
}
