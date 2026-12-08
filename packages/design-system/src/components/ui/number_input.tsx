import type * as React from 'react'
import { useId, useRef } from 'react'
import { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

/*
 * The box of the input, drawn by the group, so a prefix and a suffix sit
 * inside the box beside the editable text: 40px high, 8px corners, a 1px `--input` border
 * with a darker bottom edge in light mode, `shadow-xs`, and a quiet focus
 * ring. The group leaves room on the right for the step buttons. The focus,
 * the invalid and the disabled styles follow the state of the input.
 */
const groupClasses =
  'relative flex h-10 w-full min-w-0 rounded-md border border-input border-b-[color-mix(in_oklab,var(--input)_80%,var(--foreground))] bg-background pr-8 shadow-xs transition-[color,border-color,box-shadow] has-[[data-slot=number-input-input]:focus-visible]:border-ring has-[[data-slot=number-input-input]:focus-visible]:ring-2 has-[[data-slot=number-input-input]:focus-visible]:ring-ring/25 has-[[data-slot=number-input-input]:disabled]:cursor-not-allowed has-[[data-slot=number-input-input]:disabled]:opacity-50 has-[[data-slot=number-input-input]:disabled]:shadow-none has-[[data-slot=number-input-input][aria-invalid=true]]:border-destructive has-[[data-slot=number-input-input][aria-invalid=true]]:border-b-destructive has-[[data-slot=number-input-input][aria-invalid=true]]:ring-0 dark:border-b-input dark:bg-input/30 dark:shadow-none'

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

/*
 * One step button. The two buttons stack inside the input on the right, 4px
 * from its edges, so their corners are the corners of the input less 4px.
 * A button at a limit is disabled by Base UI, and draws at 40%.
 */
const stepClasses =
  'flex flex-1 items-center justify-center text-muted-foreground transition-[color,background-color] hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 [&>svg]:size-3'

/**
 * A number input on Base UI `NumberField`, with an up button and a down
 * button stacked inside it on the right. The arrow keys step the value too.
 *
 * It takes the props of the Base UI root, such as `value`, `onValueChange`,
 * `format`, `locale`, `min`, `max`, `step`, `allowOutOfRange` and `disabled`.
 * A cleared input gives `null` to `onValueChange`. Inside a Base UI `Field`,
 * it takes the label of the field.
 *
 * With `format.maximumFractionDigits` at 0, the input takes only whole
 * numbers: it refuses the key of the decimal mark of the locale, such as "."
 * in en-US and "," in de-DE. A pasted fraction is rounded by Base UI.
 *
 * With `steppers={false}`, the input has no step buttons, and the arrow keys
 * do not step the value. Use it for a number that is not a quantity, such as
 * an order number. `monospace` draws the value in the monospace font.
 *
 * `prefix` is a fixed text before the value, such as "$", and `suffix` is a
 * fixed text after the value, such as "%" or "kg". Each one shows in the
 * muted colour. It is outside the text that the person edits, so the value
 * does not hold it. The input names it as its description.
 */
function NumberInput({
  className,
  format,
  locale,
  steppers = true,
  monospace = false,
  prefix,
  suffix,
  ...props
}: Omit<React.ComponentProps<typeof NumberFieldPrimitive.Root>, 'children' | 'render'> & {
  steppers?: boolean | undefined
  monospace?: boolean | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const variantClasses = getVariantClasses('cn-number-input', {
    steppers: steppers ? 'on' : 'off',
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
        className={cn(
          groupClasses,
          !steppers && 'pr-2',
          getVariantClasses('cn-number-input-group', {})
        )}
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
            if (!steppers && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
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
        {steppers && (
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
        )}
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  )
}

export { NumberInput }
