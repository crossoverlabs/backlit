import type * as React from 'react'
import { useRef, useState } from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Tooltip } from './tooltip.tsx'
import { TooltipContent } from './tooltip_content.tsx'
import { TooltipTrigger } from './tooltip_trigger.tsx'

/** The text of the tooltip of a `CopyChip` in each state. */
export type CopyChipLabels = {
  /** Shows on hover and on focus. */
  copy: string
  /** Shows for about 1 second after the value is on the clipboard. */
  copied: string
  /** Shows for about 1 second when the browser refuses the clipboard. */
  failed: string
}

type CopyStatus = 'idle' | 'copied' | 'failed'

/** The labels of a `CopyChip` that the caller does not translate. */
const DEFAULT_LABELS: CopyChipLabels = { copy: 'Copy', copied: 'Copied', failed: 'Copy failed' }

/** How long "Copied" and "Copy failed" show, in milliseconds. */
const STATUS_DURATION = 1000

/*
 * Monospace text on the `--secondary` fill, with no icon, because an icon
 * that shows on hover makes the chip wider. On hover, the fill mixes in 10%
 * of the text colour. The chip trims its text box to the cap height and the
 * baseline, so the 5px above the digits and the 5px below them look equal.
 * A browser without `text-box` draws the normal line box. While it is
 * pressed, the chip scales to 0.96.
 */
const chipClasses =
  'inline-block rounded-md bg-secondary px-1.5 py-1.25 font-mono text-[0.8125rem] whitespace-nowrap text-secondary-foreground [text-box:trim-both_cap_alphabetic] transition-[background-color,box-shadow,scale] outline-none hover:bg-[color-mix(in_oklab,var(--secondary),var(--secondary-foreground)_10%)] focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-96'

/**
 * A value that a person copies with one click, such as an order number. The
 * whole chip is the button. It shows `value`, and a click puts `value` on the
 * clipboard.
 *
 * A tooltip says "Copy" on hover. After a click, it says "Copied" for about
 * 1 second. When the browser refuses the clipboard, such as on a page over
 * `http` that is not `localhost`, it says "Copy failed" for about 1 second.
 * The caller passes translated `labels`.
 *
 * `prefix` is free text tight before the value, in the muted colour, such as
 * the "#" of "#104213". The click puts only `value` on the clipboard.
 *
 * The click stops at the chip, so a parent element, such as a row that opens
 * the record, does not get it.
 */
function CopyChip({
  value,
  prefix,
  labels = DEFAULT_LABELS,
  className,
  onClick,
  ...props
}: Omit<React.ComponentProps<'button'>, 'children' | 'value' | 'type' | 'prefix'> & {
  value: string
  prefix?: string | undefined
  labels?: CopyChipLabels | undefined
}) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<CopyStatus>('idle')
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  /**
   * Shows "Copied" or "Copy failed", and goes back to "Copy" after
   * `STATUS_DURATION`. A second click starts the duration again.
   */
  function showStatus(next: Exclude<CopyStatus, 'idle'>) {
    setStatus(next)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setStatus('idle'), STATUS_DURATION)
  }

  function copy(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    onClick?.(event)

    /*
     * The browser gives no clipboard on a page that is not secure, such as a
     * page over `http` that is not `localhost`. It rejects with a
     * `DOMException` when it blocks the clipboard.
     */
    if (!('clipboard' in navigator)) {
      showStatus('failed')
      return
    }
    navigator.clipboard.writeText(value).then(
      () => showStatus('copied'),
      (error: unknown) => {
        if (error instanceof DOMException) {
          showStatus('failed')
          return
        }
        throw error
      }
    )
  }

  const label =
    status === 'copied' ? labels.copied : status === 'failed' ? labels.failed : labels.copy

  return (
    <Tooltip data-slot="copy-chip-tooltip" open={open || status !== 'idle'} onOpenChange={setOpen}>
      <TooltipTrigger
        closeOnClick={false}
        render={
          <button
            type="button"
            data-slot="copy-chip"
            data-status={status}
            className={cn(chipClasses, className, getVariantClasses('cn-copy-chip', { status }))}
            onClick={copy}
            {...props}
          />
        }
      >
        {prefix !== undefined && prefix !== '' && (
          <span
            data-slot="copy-chip-prefix"
            className={cn('text-muted-foreground', getVariantClasses('cn-copy-chip-prefix', {}))}
          >
            {prefix}
          </span>
        )}
        {value}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export { CopyChip }
