/*
 * A row of starter prompts, scrolled sideways when they do not fit. Vendored
 * from AI Elements and restyled on the coss primitives.
 */

import type React from 'react'
import { useCallback } from 'react'

import { cn } from '../../lib/utils.ts'
import { Button } from '../ui/button.tsx'
import { ScrollArea, ScrollBar } from '../ui/scroll-area.tsx'

export type SuggestionsProps = React.ComponentProps<typeof ScrollArea>

export function Suggestions({
  className,
  children,
  ...props
}: SuggestionsProps): React.ReactElement {
  return (
    <ScrollArea className="w-full whitespace-nowrap" data-slot="suggestions" {...props}>
      <div className={cn('flex w-max flex-nowrap items-center gap-2', className)}>{children}</div>
      <ScrollBar className="hidden" orientation="horizontal" />
    </ScrollArea>
  )
}

export type SuggestionProps = Omit<React.ComponentProps<typeof Button>, 'onClick'> & {
  suggestion: string
  onClick?: (suggestion: string) => void
}

/** One starter prompt. The click hands back the text, ready to send. */
export function Suggestion({
  suggestion,
  onClick,
  className,
  variant = 'outline',
  size = 'sm',
  children,
  ...props
}: SuggestionProps): React.ReactElement {
  const handleClick = useCallback(() => onClick?.(suggestion), [onClick, suggestion])

  return (
    <Button
      className={cn('rounded-full px-4', className)}
      data-slot="suggestion"
      onClick={handleClick}
      size={size}
      type="button"
      variant={variant}
      {...props}
    >
      {children || suggestion}
    </Button>
  )
}
