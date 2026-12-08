import type * as React from 'react'
import { Meter as MeterPrimitive } from '@base-ui/react/meter'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A value against a total, such as emails sent of recipients, drawn as a thin
 * bar. The track fills `value / max` from the start, kept between 0 and 1: a
 * value above `max` fills the track and stops, and a negative value leaves it
 * empty. A `max` of 0 or less has no share, so the track stays empty.
 *
 * It is the meter of Base UI, with its role and `aria-valuenow`. Screen
 * readers read the fill as a percentage. The caller gives the bar a name with
 * `aria-label` or `aria-labelledby`, and draws any text next to it.
 *
 * `tone` gives the meaning of the colour of the fill, such as `danger` for a
 * quota that is nearly used. The fill writes it as `data-tone`, and draws in
 * `--tone`. With no tone, the fill draws in the text colour at 70%.
 *
 * The track uses `--secondary`, because `--muted` is darker than the
 * background in the dark mode. A meter that gets the keyboard focus, such as
 * the trigger of a tooltip, draws the focus ring.
 */
function Meter({
  value,
  max,
  tone,
  className,
  ...props
}: Omit<MeterPrimitive.Root.Props, 'value' | 'max' | 'min' | 'children' | 'format'> & {
  value: number
  max: number
  tone?: string | undefined
}) {
  const fill = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0

  return (
    <MeterPrimitive.Root
      data-slot="meter"
      value={value}
      min={0}
      max={max}
      getAriaValueText={() =>
        new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 }).format(
          fill
        )
      }
      className={cn(
        'w-full rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        className,
        getVariantClasses('cn-meter', {})
      )}
      {...props}
    >
      <MeterPrimitive.Track
        data-slot="meter-track"
        className={cn(
          'h-1.5 w-full overflow-hidden rounded-full bg-secondary',
          getVariantClasses('cn-meter-track', {})
        )}
      >
        <MeterPrimitive.Indicator
          data-slot="meter-indicator"
          data-tone={tone}
          className={cn(
            'h-full rounded-full',
            tone === undefined ? 'bg-foreground/70' : 'bg-(--tone)',
            getVariantClasses('cn-meter-indicator', {})
          )}
          style={{ width: `${fill * 100}%` }}
        />
      </MeterPrimitive.Track>
    </MeterPrimitive.Root>
  )
}

/**
 * The text next to a meter, on one line: the percentage in the colour of the
 * text, then the count in the muted colour, such as "42% $4,200 / $10,000".
 * Each part is optional, so a meter with no total can show the count alone.
 */
function MeterText({
  percentage,
  count,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  percentage?: React.ReactNode
  count?: React.ReactNode
}) {
  return (
    <span
      data-slot="meter-text"
      className={cn(
        'inline-flex items-baseline gap-2 whitespace-nowrap tabular-nums',
        className,
        getVariantClasses('cn-meter-text', {})
      )}
      {...props}
    >
      {percentage !== undefined && (
        <span data-slot="meter-percentage" className={getVariantClasses('cn-meter-percentage', {})}>
          {percentage}
        </span>
      )}
      {count !== undefined && (
        <span
          data-slot="meter-count"
          className={cn('text-muted-foreground', getVariantClasses('cn-meter-count', {}))}
        >
          {count}
        </span>
      )}
    </span>
  )
}

export { Meter, MeterText }
