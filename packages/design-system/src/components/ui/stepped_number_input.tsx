import type * as React from 'react'
import { useId, useRef } from 'react'
import { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { NumberInputKeys } from '../../number/number_input_keys.ts'
import { Icon } from '../../icons/icon.tsx'

/*
 * Draw the border, shadow and focus ring around the whole group so the prefix
 * and suffix sit inside the input. Follow the input’s focus, validation and
 * disabled states. Reserve space on the right for the step buttons.
 */
const groupClasses =
  'relative flex h-10 w-full min-w-0 rounded-md border border-input border-b-[color-mix(in_oklab,var(--input)_80%,var(--foreground))] bg-background pr-8 shadow-xs transition-[color,border-color,box-shadow] has-[[data-slot=number-input-input]:focus-visible]:border-ring has-[[data-slot=number-input-input]:focus-visible]:ring-2 has-[[data-slot=number-input-input]:focus-visible]:ring-ring/25 has-[[data-slot=number-input-input]:disabled]:cursor-not-allowed has-[[data-slot=number-input-input]:disabled]:opacity-50 has-[[data-slot=number-input-input]:disabled]:shadow-none has-[[data-slot=number-input-input][aria-invalid=true]]:border-destructive has-[[data-slot=number-input-input][aria-invalid=true]]:border-b-destructive has-[[data-slot=number-input-input][aria-invalid=true]]:ring-0 dark:border-b-input dark:bg-input/30 dark:shadow-none'

/* Use left-aligned tabular digits. The surrounding group supplies the border. */
const inputClasses =
  'h-full min-w-0 flex-1 bg-transparent py-2 pr-1 pl-3 text-sm text-foreground tabular-nums outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed'

/* Keep the prefix outside the editable text. Clicking it focuses the input. */
const prefixClasses =
  'flex shrink-0 cursor-text items-center pr-1 pl-3 text-sm whitespace-nowrap text-muted-foreground select-none'

/* Keep the suffix outside the editable text. Clicking it focuses the input. */
const suffixClasses =
  'flex shrink-0 cursor-text items-center pr-2 pl-1 text-sm whitespace-nowrap text-muted-foreground select-none'

/*
 * Stack the step buttons 4px inside the right edge. Reduce their corner radius
 * by the same amount. Base UI disables each button at its limit.
 */
const stepClasses =
  'flex flex-1 items-center justify-center text-muted-foreground transition-[color,background-color] hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 [&>svg]:size-3'

/** Let users adjust the value with the two step buttons or the arrow keys. */
function SteppedNumberInput({
  className,
  format,
  locale,
  monospace: isMonospace = false,
  prefix,
  suffix,
  ...props
}: Omit<React.ComponentProps<typeof NumberFieldPrimitive.Root>, 'children' | 'render'> & {
  monospace?: boolean | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const variantClasses = getVariantClasses('cn-number-input', {
    steppers: 'on',
    font: isMonospace ? 'mono' : 'sans',
  })
  const keys = new NumberInputKeys(format, locale)
  const prefixId = useId()
  const suffixId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const describedBy = [
    prefix === undefined ? [] : [prefixId],
    suffix === undefined ? [] : [suffixId],
  ]
    .flat()
    .join(' ')

  function handlePointerDown(event: React.PointerEvent<HTMLSpanElement>) {
    event.preventDefault()
    inputRef.current?.focus()
  }

  const rootClasses: React.ComponentProps<typeof NumberFieldPrimitive.Root>['className'] =
    typeof className === 'function'
      ? (state) => cn('w-full', className(state), variantClasses)
      : cn('w-full', className, variantClasses)

  return (
    <NumberFieldPrimitive.Root
      data-slot="number-input"
      className={rootClasses}
      format={format}
      locale={locale}
      {...props}
    >
      <NumberFieldPrimitive.Group
        data-slot="number-input-group"
        className={cn(groupClasses, getVariantClasses('cn-number-input-group', {}))}
      >
        {prefix !== undefined && (
          <span
            id={prefixId}
            data-slot="number-input-prefix"
            className={cn(prefixClasses, getVariantClasses('cn-number-input-prefix', {}))}
            onPointerDown={handlePointerDown}
          >
            {prefix}
          </span>
        )}
        <NumberFieldPrimitive.Input
          ref={inputRef}
          data-slot="number-input-input"
          aria-describedby={describedBy === '' ? undefined : describedBy}
          className={cn(
            inputClasses,
            prefix !== undefined && 'pl-0',
            isMonospace && 'font-mono',
            getVariantClasses('cn-number-input-input', {})
          )}
          onKeyDown={(event) => {
            if (!keys.allows(event.key)) {
              event.preventDefault()
            }
          }}
        />
        {suffix !== undefined && (
          <span
            id={suffixId}
            data-slot="number-input-suffix"
            className={cn(suffixClasses, getVariantClasses('cn-number-input-suffix', {}))}
            onPointerDown={handlePointerDown}
          >
            {suffix}
          </span>
        )}
        <span
          data-slot="number-input-steppers"
          className={cn(
            'absolute inset-y-1 right-1 flex w-7 flex-col overflow-hidden rounded-[calc(var(--radius-md)-0.25rem)]',
            getVariantClasses('cn-number-input-steppers', {})
          )}
        >
          <NumberFieldPrimitive.Increment
            data-slot="number-input-increment"
            className={cn(stepClasses, getVariantClasses('cn-number-input-increment', {}))}
          >
            <Icon name="chevron-up" aria-hidden />
          </NumberFieldPrimitive.Increment>
          <NumberFieldPrimitive.Decrement
            data-slot="number-input-decrement"
            className={cn(stepClasses, getVariantClasses('cn-number-input-decrement', {}))}
          >
            <Icon name="chevron-down" aria-hidden />
          </NumberFieldPrimitive.Decrement>
        </span>
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  )
}

export { SteppedNumberInput }
