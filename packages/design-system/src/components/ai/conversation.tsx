/*
 * The conversation region of a chat: a scroll container that stays pinned to
 * the bottom while messages stream, lets go when the person scrolls up, and
 * offers a button back down. Vendored from AI Elements and restyled on the
 * coss primitives. The pinning comes from `use-stick-to-bottom`.
 */

import type React from 'react'
import { ArrowDownIcon } from 'lucide-react'
import { StickToBottom, useStickToBottomContext } from 'use-stick-to-bottom'

import { cn } from '../../lib/utils.ts'
import { Button } from '../ui/button.tsx'

export type ConversationProps = React.ComponentProps<typeof StickToBottom>

export function Conversation({ className, ...props }: ConversationProps): React.ReactElement {
  return (
    <StickToBottom
      className={cn('relative flex-1 overflow-y-hidden', className)}
      data-slot="conversation"
      initial="smooth"
      resize="smooth"
      role="log"
      {...props}
    />
  )
}

export type ConversationContentProps = React.ComponentProps<typeof StickToBottom.Content>

export function ConversationContent({
  className,
  ...props
}: ConversationContentProps): React.ReactElement {
  return (
    <StickToBottom.Content
      className={cn('flex flex-col gap-6 p-4', className)}
      data-slot="conversation-content"
      {...props}
    />
  )
}

export type ConversationEmptyStateProps = React.ComponentProps<'div'> & {
  title?: string
  description?: string
  icon?: React.ReactNode
}

export function ConversationEmptyState({
  className,
  title = 'No messages yet',
  description = 'Start a conversation to see messages here',
  icon,
  children,
  ...props
}: ConversationEmptyStateProps): React.ReactElement {
  return (
    <div
      className={cn(
        'flex size-full flex-col items-center justify-center gap-3 p-8 text-center',
        className
      )}
      data-slot="conversation-empty-state"
      {...props}
    >
      {children ?? (
        <>
          {icon && <div className="text-muted-foreground">{icon}</div>}
          <div className="space-y-1">
            <h3 className="font-medium text-sm">{title}</h3>
            {description && <p className="text-muted-foreground text-sm">{description}</p>}
          </div>
        </>
      )}
    </div>
  )
}

export type ConversationScrollButtonProps = React.ComponentProps<typeof Button>

/** Shown only while the person has scrolled away from the latest message. */
export function ConversationScrollButton({
  className,
  ...props
}: ConversationScrollButtonProps): React.ReactElement | null {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext()

  if (isAtBottom) {
    return null
  }

  return (
    <Button
      aria-label="Scroll to latest"
      className={cn('absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full', className)}
      data-slot="conversation-scroll-button"
      onClick={() => scrollToBottom()}
      size="icon"
      type="button"
      variant="outline"
      {...props}
    >
      <ArrowDownIcon className="size-4" />
    </Button>
  )
}
