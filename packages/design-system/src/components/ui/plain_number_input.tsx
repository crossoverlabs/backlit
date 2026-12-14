import type * as React from 'react'
import { useId, useRef } from 'react'
import { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * The box of the input, drawn by the group, so a prefix and a suffix sit
 * inside the box beside the editable text: 40px high, 8px corners, a 1px `--input` border
 * with a darker bottom edge in light mode, `shadow-xs`, and a quiet focus
 * ring. The group has no step buttons, so it leaves 8px on the right. The
 * focus, the invalid and the disabled styles follow the state of the input.
 */
const groupClasses =
  'relative flex h-10 w-full min-w-0 rounded-md border border-input border-b-[color-mix(in_oklab,var(--input)_80%,var(--foreground))] bg-background pr-2 shadow-xs transition-[color,border-color,box-shadow] has-[[data-slot=number-input-input]:focus-visible]:border-ring has-[[data-slot=number-input-input]:focus-visible]:ring-2 has-[[data-slot=number-input-input]:focus-visible]:ring-ring/25 has-[[data-slot=number-input-input]:disabled]:cursor-not-allowed has-[[data-slot=number-input-input]:disabled]:opacity-50 has-[[data-slot=number-input-input]:disabled]:shadow-none has-[[data-slot=number-input-input][aria-invalid=true]]:border-destructive has-[[data-slot=number-input-input][aria-invalid=true]]:border-b-destructive has-[[data-slot=number-input-input][aria-invalid=true]]:ring-0 dark:border-b-input dark:bg-input/30 dark:shadow-none'

/*
 * The editable text, with tabular figures, 14px text and no box of its own.
 * The value stays at the left edge, as in the text input.
 */
const inputClasses =
  'h-full min-w-0 flex-1 bg-transparent py-2 pr-1 pl-3 text-sm text-foreground tabular-nums outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed'

/*
 * The fixed text before the value, in the muted colour. The person cannot
 * select or edit it. A press on it puts the focus in the input. The editable
 * text then starts 4px after it.
 */
const prefixClasses =
  'flex shrink-0 cursor-text items-center pr-1 pl-3 text-sm whitespace-nowrap text-muted-foreground select-none'

/*
 * The fixed text after the value, in the muted colour. The person cannot
 * select or edit it. A press on it puts the focus in the input.
 */
const suffixClasses =
  'flex shrink-0 cursor-text items-center pr-2 pl-1 text-sm whitespace-nowrap text-muted-foreground select-none'

/**
 * A number input with no step buttons. The arrow keys do not step the value.
 * `NumberInput` draws it when `steppers` is off.
 */
function PlainNumberInput({
  className,
  format,
  locale,
  monospace = false,
  prefix,
  suffix,
  ...props
}: Omit<React.ComponentProps<typeof NumberFieldPrimitive.Root>, 'children' | 'render'> & {
  monospace?: boolean | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const variantClasses = getVariantClasses('cn-number-input', {
    steppers: 'off',
    font: monospace ? 'mono' : 'sans',
  })
  const decimalMark =
    format?.maximumFractionDigits === 0
      ? new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')
          ?.value
      : undefined
  const prefixId = useId()
  const suffixId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const describedBy = [
    prefix === undefined ? [] : [prefixId],
    suffix === undefined ? [] : [suffixId],
  ]
    .flat()
    .join(' ')

  function focusInput(event: React.PointerEvent<HTMLSpanElement>) {
    event.preventDefault()
    inputRef.current?.focus()
  }

  return (
    <NumberFieldPrimitive.Root
      data-slot="number-input"
      className={cn('w-full', className, variantClasses)}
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
            onPointerDown={focusInput}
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
            monospace && 'font-mono',
            getVariantClasses('cn-number-input-input', {})
          )}
          onKeyDown={(event) => {
            if (decimalMark !== undefined && event.key === decimalMark) {
              event.preventDefault()
            }
            /*
             * Base UI steps the value on Arrow Up and Arrow Down, and skips a
             * key event that is already prevented.
             */
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault()
            }
          }}
        />
        {suffix !== undefined && (
          <span
            id={suffixId}
            data-slot="number-input-suffix"
            className={cn(suffixClasses, getVariantClasses('cn-number-input-suffix', {}))}
            onPointerDown={focusInput}
          >
            {suffix}
          </span>
        )}
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  )
}

export { PlainNumberInput }
