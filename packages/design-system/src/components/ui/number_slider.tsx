import type * as React from 'react'
import { Slider as SliderPrimitive } from '@base-ui/react/slider'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * The thumb: a 16px circle with a 1px border and `shadow-xs`, as the number
 * input draws its box. It is white in light mode, and takes the background in
 * dark mode. It draws the focus ring of the input when the
 * keyboard or a drag gives it the focus. Only the ring transitions.
 */
const thumbClasses =
  'block size-4 shrink-0 rounded-full border border-input border-b-[color-mix(in_oklab,var(--input)_80%,var(--foreground))] bg-white shadow-xs transition-[box-shadow] outline-none select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/25 data-dragging:ring-2 data-dragging:ring-ring/25 dark:border-b-input dark:bg-background'

/**
 * A number between `min` and `max`, picked by dragging a thumb along a track,
 * on Base UI `Slider`. The arrow keys step the value by `step`. It draws the
 * value and the track, and not the label: inside a Base UI `Field`, it takes
 * the label of the field.
 *
 * `valueText` is the value as the caller formats it, such as "15%". It shows
 * on a row above the track, at the right. With no `valueText`, the row is
 * empty, and it keeps its height.
 *
 * A `value` of `null` puts the thumb at `min`. A `value` outside `min` and
 * `max` puts the thumb at the nearer end. In both cases `onValueChange` is
 * not called until the person moves the thumb, so the caller keeps its value.
 * A key that leaves the thumb where it is, such as Arrow Left at `min`, does
 * not call it.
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
  const position = value === null ? min : Math.min(Math.max(value, min), max)

  return (
    <SliderPrimitive.Root
      data-slot="number-slider"
      className={cn(
        'flex w-full flex-col gap-2 data-disabled:cursor-not-allowed data-disabled:opacity-50',
        className,
        getVariantClasses('cn-number-slider', {})
      )}
      value={position}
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
