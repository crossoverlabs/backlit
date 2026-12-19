import { Meter as MeterPrimitive } from '@base-ui/react/meter'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { MeterShare } from '../../meter/meter_share.ts'

/**
 * Show progress toward a total, such as the number of recipients emailed. Clamp
 * the fill to 0–100%. A nonpositive maximum leaves the track empty.
 *
 * Base UI exposes the meter role and percentage to screen readers. Supply an
 * accessible name with `aria-label` or `aria-labelledby` and render any
 * accompanying text separately.
 *
 * The fill uses `--tone` when a tone is set and the text color at 70% opacity
 * otherwise. The track uses `--secondary` so it stays visible in dark mode.
 * Keyboard focus adds a ring when the meter acts as a tooltip trigger.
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
  const share = new MeterShare(value, max)
  const baseClasses =
    'w-full rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50'
  const variantClasses = getVariantClasses('cn-meter', {})
  const classes: MeterPrimitive.Root.Props['className'] =
    typeof className === 'function'
      ? (state) => cn(baseClasses, className(state), variantClasses)
      : cn(baseClasses, className, variantClasses)

  return (
    <MeterPrimitive.Root
      data-slot="meter"
      value={value}
      min={0}
      max={max}
      getAriaValueText={() => share.toPercentText()}
      className={classes}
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
          style={{ width: `${share.toFill() * 100}%` }}
        />
      </MeterPrimitive.Track>
    </MeterPrimitive.Root>
  )
}

export { Meter }
