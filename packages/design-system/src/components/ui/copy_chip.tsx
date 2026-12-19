import type * as React from 'react'
import { useEffect, useRef, useState } from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Tooltip } from './tooltip.tsx'
import { TooltipContent } from './tooltip_content.tsx'
import { TooltipTrigger } from './tooltip_trigger.tsx'

/** Tooltip labels for each copy state. */
export type CopyChipLabels = {
  /** Shows on hover and on focus. */
  copy: string
  /** Shows for about 1 second after the value is on the clipboard. */
  copied: string
  /** Shows for about one second if the clipboard is unavailable or the copy fails. */
  failed: string
}

type CopyStatus = 'idle' | 'copied' | 'failed'

/** Default labels for untranslated copy chips. */
const DEFAULT_LABELS: CopyChipLabels = { copy: 'Copy', copied: 'Copied', failed: 'Copy failed' }

/** How long "Copied" and "Copy failed" show, in milliseconds. */
const STATUS_DURATION_MS = 1000

/** Track temporary copy feedback and cancel any pending reset timer on unmount. */
function useCopyStatus() {
  const [status, setStatus] = useState<CopyStatus>('idle')
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      clearTimeout(timerRef.current)
    }
  }, [])

  function showStatus(next: Exclude<CopyStatus, 'idle'>) {
    if (!isMountedRef.current) {
      return
    }
    setStatus(next)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setStatus('idle'), STATUS_DURATION_MS)
  }

  return { status, showStatus }
}

/*
 * Keep the chip width stable by changing its background on hover instead of
 * adding an icon. Trim the text box to balance the padding above and below the
 * digits.
 */
const chipClasses =
  'inline-block rounded-md bg-secondary px-1.5 py-1.25 font-mono text-[0.8125rem] whitespace-nowrap text-secondary-foreground [text-box:trim-both_cap_alphabetic] transition-[background-color,box-shadow,scale] outline-none hover:bg-[color-mix(in_oklab,var(--secondary),var(--secondary-foreground)_10%)] focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-96'

/**
 * Click anywhere on the chip to copy `value`. The muted prefix appears alongside
 * the value but stays out of the clipboard. For example, clicking "#104213"
 * copies "104213". The click stops at the chip so it cannot also open the
 * containing row.
 *
 * The tooltip shows "Copy" on hover or focus. After a click, it shows "Copied"
 * or "Copy failed" for about one second. Pass `labels` to translate these
 * messages.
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
  const [isTooltipRequested, setIsTooltipRequested] = useState(false)
  const { status, showStatus } = useCopyStatus()

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    onClick?.(event)

    /*
     * The Clipboard API can be unavailable on insecure pages. Browsers can also
     * reject a write with a `DOMException`.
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
    <Tooltip
      data-slot="copy-chip-tooltip"
      open={isTooltipRequested || status !== 'idle'}
      onOpenChange={setIsTooltipRequested}
    >
      <TooltipTrigger
        closeOnClick={false}
        render={
          <button
            type="button"
            data-slot="copy-chip"
            data-status={status}
            className={cn(chipClasses, className, getVariantClasses('cn-copy-chip', { status }))}
            onClick={handleClick}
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
