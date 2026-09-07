/*
 * One tool call in a chat: a header with the tool's name and state, and a
 * panel that opens to show what went in and what came out. Vendored from AI
 * Elements and restyled on the coss primitives. The JSON is shown as plain
 * preformatted text, not through a syntax highlighter.
 */

import type React from 'react'
import { isValidElement } from 'react'
import type { DynamicToolUIPart, ToolUIPart } from 'ai'
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CircleIcon,
  ClockIcon,
  WrenchIcon,
  XCircleIcon,
} from 'lucide-react'

import { cn } from '../../lib/utils.ts'
import { Badge } from '../ui/badge.tsx'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx'

export type ToolPart = ToolUIPart | DynamicToolUIPart

export type ToolProps = React.ComponentProps<typeof Collapsible>

export function Tool({ className, ...props }: ToolProps): React.ReactElement {
  return (
    <Collapsible
      className={cn('group w-full rounded-lg border', className)}
      data-slot="tool"
      {...props}
    />
  )
}

/** The plain words and the badge variant for each state a tool part reports. */
const STATES: Record<
  ToolPart['state'],
  { label: string; variant: React.ComponentProps<typeof Badge>['variant']; icon: React.ReactNode }
> = {
  'input-streaming': { label: 'Pending', variant: 'outline', icon: <CircleIcon /> },
  'input-available': {
    label: 'Running',
    variant: 'outline',
    icon: <ClockIcon className="animate-pulse" />,
  },
  'approval-requested': { label: 'Waiting for approval', variant: 'warning', icon: <ClockIcon /> },
  'approval-responded': { label: 'Answered', variant: 'warning', icon: <CheckCircleIcon /> },
  'output-available': { label: 'Done', variant: 'success', icon: <CheckCircleIcon /> },
  'output-denied': { label: 'Denied', variant: 'error', icon: <XCircleIcon /> },
  'output-error': { label: 'Failed', variant: 'error', icon: <XCircleIcon /> },
}

export function ToolStateBadge({ state }: { state: ToolPart['state'] }): React.ReactElement {
  const { label, variant, icon } = STATES[state]
  return (
    <Badge className="gap-1.5" variant={variant}>
      {icon}
      {label}
    </Badge>
  )
}

export type ToolHeaderProps = {
  title?: string
  className?: string
} & (
  | { type: ToolUIPart['type']; state: ToolUIPart['state']; toolName?: never }
  | { type: DynamicToolUIPart['type']; state: DynamicToolUIPart['state']; toolName: string }
)

/** The clickable header: the tool's name and its state. Opens the panel. */
export function ToolHeader({
  className,
  title,
  type,
  state,
  toolName,
  ...props
}: ToolHeaderProps): React.ReactElement {
  const derivedName = type === 'dynamic-tool' ? toolName : type.split('-').slice(1).join('-')

  return (
    <CollapsibleTrigger
      className={cn('flex w-full items-center justify-between gap-4 p-3', className)}
      data-slot="tool-header"
      {...props}
    >
      <div className="flex items-center gap-2">
        <WrenchIcon className="size-4 text-muted-foreground" />
        <span className="font-medium text-sm">{title ?? derivedName}</span>
        <ToolStateBadge state={state} />
      </div>
      <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-open:rotate-180" />
    </CollapsibleTrigger>
  )
}

export type ToolContentProps = React.ComponentProps<typeof CollapsibleContent>

export function ToolContent({ className, ...props }: ToolContentProps): React.ReactElement {
  return (
    <CollapsibleContent
      className={cn('space-y-4 px-4 pb-4', className)}
      data-slot="tool-content"
      {...props}
    />
  )
}

/** JSON as preformatted text, in the muted block the coss theme gives code. */
function JsonBlock({
  value,
  className,
}: {
  value: unknown
  className?: string
}): React.ReactElement {
  return (
    <pre
      className={cn(
        'overflow-x-auto rounded-md bg-muted/50 p-3 font-mono text-xs text-foreground',
        className
      )}
    >
      {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
    </pre>
  )
}

export type ToolInputProps = React.ComponentProps<'div'> & {
  input: ToolPart['input']
}

export function ToolInput({ className, input, ...props }: ToolInputProps): React.ReactElement {
  return (
    <div className={cn('space-y-2 overflow-hidden', className)} data-slot="tool-input" {...props}>
      <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        Parameters
      </h4>
      <JsonBlock value={input} />
    </div>
  )
}

export type ToolOutputProps = React.ComponentProps<'div'> & {
  output: ToolPart['output']
  errorText: ToolPart['errorText']
}

export function ToolOutput({
  className,
  output,
  errorText,
  ...props
}: ToolOutputProps): React.ReactElement | null {
  if (!(output || errorText)) {
    return null
  }

  return (
    <div className={cn('space-y-2', className)} data-slot="tool-output" {...props}>
      <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {errorText ? 'Error' : 'Result'}
      </h4>
      {errorText && (
        <div className="rounded-md bg-destructive/10 p-3 text-destructive text-xs">{errorText}</div>
      )}
      {output !== undefined && (isValidElement(output) ? output : <JsonBlock value={output} />)}
    </div>
  )
}
