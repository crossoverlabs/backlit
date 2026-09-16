import { Slider as SliderPrimitive } from '@base-ui/react/slider'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A control that picks a number, or a pair of numbers, from a range.
 *
 * One thumb or two: the count comes from the value. Give a number for one
 * thumb and an array of two numbers for a range. There is no second
 * component for a range.
 *
 * The callbacks are the ones of the primitive, and they are not wrapped.
 * `onValueChange` reports every move, including each frame of a drag.
 * `onValueCommitted` reports only when the move ends, which is the one to
 * use when the answer is costly, such as a filter that writes to the address
 * of the page.
 *
 * The thumbs are inset at the ends of the track, so a thumb at `min` or at
 * `max` does not hang past it.
 *
 * A slider holds a range input for each thumb, so more than one input can
 * carry the value and a `label` beside it cannot name them. Name it with
 * `SliderLabel`, which the primitive ties to every thumb, or with an
 * `aria-label` when there is no text to show.
 */
function Slider<Value extends number | readonly number[] = number | readonly number[]>({
  className,
  children,
  value,
  defaultValue,
  min = 0,
  max = 100,
  thumbAlignment = 'edge',
  ...props
}: SliderPrimitive.Root.Props<Value>) {
  /*
   * The number of thumbs follows the value. A value that is not an array
   * draws one thumb, and so does no value at all.
   */
  const source = value ?? defaultValue
  const thumbCount = Array.isArray(source) ? source.length : 1

  const variantClasses = getVariantClasses('cn-slider', {})
  const classes = cn(
    'data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full',
    className,
    variantClasses
  )

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={classes}
      value={value}
      defaultValue={defaultValue}
      min={min}
      max={max}
      thumbAlignment={thumbAlignment}
      {...props}
    >
      {children}
      <SliderPrimitive.Control
        data-slot="slider-control"
        className="flex touch-none items-center select-none data-[orientation=horizontal]:w-full data-[orientation=horizontal]:min-w-44 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:flex-col data-disabled:pointer-events-none data-disabled:opacity-50"
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow rounded-full bg-input select-none data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-indicator"
            className="rounded-full bg-primary select-none"
          />
          {Array.from({ length: thumbCount }, (_, index) => (
            <SliderPrimitive.Thumb
              key={index}
              index={index}
              data-slot="slider-thumb"
              className="block size-4 shrink-0 rounded-full border border-input bg-background shadow-xs transition-[box-shadow,scale] outline-none select-none has-focus-visible:ring-3 has-focus-visible:ring-ring/50 data-dragging:scale-110 data-disabled:pointer-events-none"
            />
          ))}
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

/**
 * The name of the slider.
 *
 * The primitive ties it to every thumb, so it names a range as well as a
 * single value. It draws a `div`, not a `label`, because a `label` names one
 * element and a range holds two inputs.
 */
function SliderLabel({ className, ...props }: SliderPrimitive.Label.Props) {
  const variantClasses = getVariantClasses('cn-slider-label', {})
  const classes = cn(
    'text-sm leading-none font-medium select-none in-data-disabled:opacity-50',
    className,
    variantClasses
  )

  return <SliderPrimitive.Label data-slot="slider-label" className={classes} {...props} />
}

/**
 * The value of the slider, as text.
 *
 * It draws an `output` element. Give it a function to write the value your
 * own way, such as a range with a word between its ends.
 */
function SliderValue({ className, ...props }: SliderPrimitive.Value.Props) {
  const variantClasses = getVariantClasses('cn-slider-value', {})
  const classes = cn('text-sm text-muted-foreground tabular-nums', className, variantClasses)

  return <SliderPrimitive.Value data-slot="slider-value" className={classes} {...props} />
}

export { Slider, SliderLabel, SliderValue }
