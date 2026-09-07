/*
 * One message of a chat and its parts: the bubble, the streamed markdown
 * response, and the action buttons under it. Vendored from AI Elements and
 * restyled on the coss primitives. Branching is left out.
 */

import type React from 'react'
import { memo } from 'react'
import { Streamdown } from 'streamdown'
import type { UIMessage } from 'ai'

import { cn } from '../../lib/utils.ts'
import { Button } from '../ui/button.tsx'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip.tsx'

export type MessageProps = React.ComponentProps<'div'> & {
  from: UIMessage['role']
}

export function Message({ className, from, ...props }: MessageProps): React.ReactElement {
  return (
    <div
      className={cn(
        'group flex w-full max-w-[95%] flex-col gap-2',
        from === 'user' ? 'is-user ml-auto justify-end' : 'is-assistant',
        className
      )}
      data-slot="message"
      {...props}
    />
  )
}

export type MessageContentProps = React.ComponentProps<'div'>

export function MessageContent({
  children,
  className,
  ...props
}: MessageContentProps): React.ReactElement {
  return (
    <div
      className={cn(
        'flex w-fit min-w-0 max-w-full flex-col gap-2 overflow-hidden text-sm',
        'group-[.is-user]:ml-auto group-[.is-user]:rounded-lg group-[.is-user]:bg-secondary group-[.is-user]:px-4 group-[.is-user]:py-3 group-[.is-user]:text-secondary-foreground',
        'group-[.is-assistant]:text-foreground',
        className
      )}
      data-slot="message-content"
      {...props}
    >
      {children}
    </div>
  )
}

export type MessageActionsProps = React.ComponentProps<'div'>

export function MessageActions({
  className,
  children,
  ...props
}: MessageActionsProps): React.ReactElement {
  return (
    <div
      className={cn('flex items-center gap-1', className)}
      data-slot="message-actions"
      {...props}
    >
      {children}
    </div>
  )
}

export type MessageActionProps = React.ComponentProps<typeof Button> & {
  tooltip?: string
  label?: string
}

/** One small action under a message: copy, retry, feedback. */
export function MessageAction({
  tooltip,
  children,
  label,
  variant = 'ghost',
  size = 'icon-sm',
  ...props
}: MessageActionProps): React.ReactElement {
  const button = (
    <Button size={size} type="button" variant={variant} {...props}>
      {children}
      <span className="sr-only">{label || tooltip}</span>
    </Button>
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

export type MessageResponseProps = React.ComponentProps<typeof Streamdown>

/**
 * The assistant's text, drawn as markdown while it streams. An unterminated
 * list or code block draws as far as it has arrived. It re-renders only
 * when the text or the animation state changes.
 */
function StreamedResponse({ className, ...props }: MessageResponseProps): React.ReactElement {
  return (
    <Streamdown
      className={cn('size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0', className)}
      {...props}
    />
  )
}

export const MessageResponse = memo(
  StreamedResponse,
  (previous, next) =>
    previous.children === next.children && previous.isAnimating === next.isAnimating
)

export type MessageToolbarProps = React.ComponentProps<'div'>

export function MessageToolbar({
  className,
  children,
  ...props
}: MessageToolbarProps): React.ReactElement {
  return (
    <div
      className={cn('mt-3 flex w-full items-center justify-between gap-4', className)}
      data-slot="message-toolbar"
      {...props}
    >
      {children}
    </div>
  )
}
