/*
 * The composer of a chat: a form with a growing text area, a footer for
 * small buttons, and a submit button that turns into stop while an answer
 * streams. Vendored from AI Elements and restyled on the coss primitives.
 * Attachments, model pickers, and speech input are left out.
 */

import type React from 'react'
import { useCallback, useState } from 'react'
import type { ChatStatus } from 'ai'
import { CornerDownLeftIcon, SquareIcon, XIcon } from 'lucide-react'

import { cn } from '../../lib/utils.ts'
import { Button } from '../ui/button.tsx'
import { Spinner } from '../ui/spinner.tsx'
import { Textarea } from '../ui/textarea.tsx'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip.tsx'

/** What the form hands to its submit handler. */
export type PromptInputMessage = {
  text: string
}

export type PromptInputProps = Omit<React.ComponentProps<'form'>, 'onSubmit'> & {
  onSubmit: (message: PromptInputMessage, event: React.FormEvent<HTMLFormElement>) => void
}

/**
 * The form. It reads the text out of its own `message` field on submit, so a
 * host passes one handler and no state. It clears the field after a submit
 * that the handler did not prevent.
 */
export function PromptInput({
  className,
  onSubmit,
  ...props
}: PromptInputProps): React.ReactElement {
  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const form = event.currentTarget
      const field = form.elements.namedItem('message')
      const text = field instanceof HTMLTextAreaElement ? field.value : ''
      onSubmit({ text }, event)
      if (!event.defaultPrevented && field instanceof HTMLTextAreaElement) {
        field.value = ''
      }
    },
    [onSubmit]
  )

  return (
    <form
      className={cn(
        'relative flex w-full flex-col rounded-lg border border-input bg-background shadow-xs/5 has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/24 dark:bg-input/32',
        className
      )}
      data-slot="prompt-input"
      onSubmit={handleSubmit}
      {...props}
    />
  )
}

export type PromptInputBodyProps = React.ComponentProps<'div'>

export function PromptInputBody({ className, ...props }: PromptInputBodyProps): React.ReactElement {
  return <div className={cn('contents', className)} data-slot="prompt-input-body" {...props} />
}

export type PromptInputTextareaProps = React.ComponentProps<typeof Textarea>

/**
 * The text area. Enter submits and Shift+Enter breaks a line. Enter is left
 * alone while an input method composes a character, and while the submit
 * button is disabled.
 */
export function PromptInputTextarea({
  onKeyDown,
  className,
  placeholder = 'What would you like to know?',
  ...props
}: PromptInputTextareaProps): React.ReactElement {
  const [composing, setComposing] = useState(false)

  const handleKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = useCallback(
    (event) => {
      onKeyDown?.(event)
      if (event.defaultPrevented || event.key !== 'Enter') return
      if (composing || event.nativeEvent.isComposing || event.shiftKey) return

      event.preventDefault()
      const { form } = event.currentTarget
      const submit = form?.querySelector('button[type="submit"]')
      if (submit instanceof HTMLButtonElement && submit.disabled) return
      form?.requestSubmit()
    },
    [onKeyDown, composing]
  )

  return (
    <Textarea
      className={cn(
        'field-sizing-content max-h-48 min-h-16 resize-none border-0 bg-transparent px-3 pt-3 shadow-none focus-visible:ring-0',
        className
      )}
      data-slot="prompt-input-textarea"
      name="message"
      onCompositionEnd={() => setComposing(false)}
      onCompositionStart={() => setComposing(true)}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      unstyled
      {...props}
    />
  )
}

export type PromptInputFooterProps = React.ComponentProps<'div'>

export function PromptInputFooter({
  className,
  ...props
}: PromptInputFooterProps): React.ReactElement {
  return (
    <div
      className={cn('flex items-center justify-between gap-1 px-2 pb-2', className)}
      data-slot="prompt-input-footer"
      {...props}
    />
  )
}

export type PromptInputToolsProps = React.ComponentProps<'div'>

export function PromptInputTools({
  className,
  ...props
}: PromptInputToolsProps): React.ReactElement {
  return (
    <div
      className={cn('flex min-w-0 items-center gap-1', className)}
      data-slot="prompt-input-tools"
      {...props}
    />
  )
}

export type PromptInputButtonProps = React.ComponentProps<typeof Button> & {
  tooltip?: string
}

/**
 * A small button in the footer. An icon on its own takes the default size;
 * a button with a word beside the icon passes `size="sm"`.
 */
export function PromptInputButton({
  variant = 'ghost',
  className,
  size = 'icon-sm',
  tooltip,
  ...props
}: PromptInputButtonProps): React.ReactElement {
  const button = (
    <Button className={className} size={size} type="button" variant={variant} {...props} />
  )

  if (!tooltip) {
    return button
  }

  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  )
}

export type PromptInputSubmitProps = React.ComponentProps<typeof Button> & {
  status?: ChatStatus
  onStop?: () => void
}

/**
 * The submit button. While an answer streams it shows stop instead, and a
 * click then calls `onStop` rather than submitting the form.
 */
export function PromptInputSubmit({
  className,
  variant = 'default',
  size = 'icon-sm',
  status,
  onStop,
  onClick,
  children,
  ...props
}: PromptInputSubmitProps): React.ReactElement {
  const generating = status === 'submitted' || status === 'streaming'

  let icon: React.ReactNode = <CornerDownLeftIcon className="size-4" />
  if (status === 'submitted') icon = <Spinner />
  else if (status === 'streaming') icon = <SquareIcon className="size-4" />
  else if (status === 'error') icon = <XIcon className="size-4" />

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (generating && onStop) {
        event.preventDefault()
        onStop()
        return
      }
      onClick?.(event)
    },
    [generating, onStop, onClick]
  )

  return (
    <Button
      aria-label={generating ? 'Stop' : 'Send'}
      className={className}
      data-slot="prompt-input-submit"
      onClick={handleClick}
      size={size}
      type={generating && onStop ? 'button' : 'submit'}
      variant={variant}
      {...props}
    >
      {children ?? icon}
    </Button>
  )
}
