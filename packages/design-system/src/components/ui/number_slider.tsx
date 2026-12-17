import type * as React from 'react'
import { Slider as SliderPrimitive } from '@base-ui/react/slider'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Match the number input’s border and shadow. Show the focus ring during
 * keyboard navigation and dragging. Animate only the ring.
 */
const thumbClasses =
  'block size-4 shrink-0 rounded-full border border-input border-b-[color-mix(in_oklab,var(--input)_80%,var(--foreground))] bg-white shadow-xs transition-[box-shadow] outline-none select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/25 data-dragging:ring-2 data-dragging:ring-ring/25 dark:border-b-input dark:bg-background'

/**
 * Drag the thumb or use the arrow keys to change the value by `step`.
 * The enclosing Base UI `Field` supplies the label. The row above the track
 * shows `valueText` on the right and keeps its height when empty.
 *
 * For `null`, place the thumb at `min`. For an out-of-range value, place it
 * at the nearest endpoint. Keep the original value until the thumb moves.
 * Pressing the left arrow at `min`, for example, leaves the thumb in place
 * and does not call `onValueChange`.
 */
function NumberSlider({
  value,
  min,
  max,
  step,
  disabled,
  name,
  onValueChange,
  onBlur,
  valueText,
  inputRef,
  className,
}: {
  value: number | null
  min: number
  max: number
  step?: number | undefined
  disabled?: boolean | undefined
  name?: string | undefined
  onValueChange?: ((value: number) => void) | undefined
  onBlur?: React.FocusEventHandler<HTMLDivElement> | undefined
  valueText?: React.ReactNode
  inputRef?: React.Ref<HTMLInputElement> | undefined
  className?: string | undefined
}) {
  const thumbPosition = value === null ? min : Math.min(Math.max(value, min), max)

  return (
    <SliderPrimitive.Root
      data-slot="number-slider"
      className={cn(
        'flex w-full flex-col gap-2 data-disabled:cursor-not-allowed data-disabled:opacity-50',
        className,
        getVariantClasses('cn-number-slider', {})
      )}
      value={thumbPosition}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      name={name}
      thumbAlignment="edge"
      onValueChange={(next) => onValueChange?.(next)}
      onBlur={onBlur}
    >
      <span
        data-slot="number-slider-value"
        className={cn(
          'min-h-5 self-end text-sm leading-5 text-foreground tabular-nums',
          getVariantClasses('cn-number-slider-value', {})
        )}
      >
        {valueText}
      </span>
      <SliderPrimitive.Control
        data-slot="number-slider-control"
        className={cn(
          'relative flex h-4 w-full touch-none items-center select-none',
          getVariantClasses('cn-number-slider-control', {})
        )}
      >
        <SliderPrimitive.Track
          data-slot="number-slider-track"
          className={cn(
            'relative h-1.5 w-full overflow-hidden rounded-full bg-secondary select-none',
            getVariantClasses('cn-number-slider-track', {})
          )}
        >
          <SliderPrimitive.Indicator
            data-slot="number-slider-indicator"
            className={cn(
              'h-full rounded-full bg-foreground/70 select-none',
              getVariantClasses('cn-number-slider-indicator', {})
            )}
          />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          data-slot="number-slider-thumb"
          inputRef={inputRef}
          className={cn(thumbClasses, getVariantClasses('cn-number-slider-thumb', {}))}
        />
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { NumberSlider }
