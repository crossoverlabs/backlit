/*
 * The card a paused tool call shows: a request while the answer is waited
 * for, then the accepted or rejected outcome. Vendored from AI Elements and
 * restyled on the coss Alert. Each part reads the state from the card, so a
 * host lists what to show in each state and nothing else.
 */

import type React from 'react'
import { createContext, use, useMemo } from 'react'
import type { ToolUIPart } from 'ai'

import { cn } from '../../lib/utils.ts'
import { Alert, AlertDescription } from '../ui/alert.tsx'
import { Button } from '../ui/button.tsx'

/** The approval of a tool part: requested, or answered with a verdict. */
export type ToolApproval =
  | { id: string; approved?: never; reason?: never }
  | { id: string; approved: boolean; reason?: string }
  | undefined

type ConfirmationContextValue = {
  approval: ToolApproval
  state: ToolUIPart['state']
}

const ConfirmationContext = createContext<ConfirmationContextValue | null>(null)

function useConfirmation(): ConfirmationContextValue {
  const context = use(ConfirmationContext)
  if (!context) {
    throw new Error('Confirmation parts must be used inside Confirmation')
  }
  return context
}

export type ConfirmationProps = React.ComponentProps<typeof Alert> & {
  approval?: ToolApproval
  state: ToolUIPart['state']
}

/** Draws nothing until the call has asked for an approval. */
export function Confirmation({
  className,
  approval,
  state,
  ...props
}: ConfirmationProps): React.ReactElement | null {
  const value = useMemo(() => ({ approval, state }), [approval, state])

  if (!approval || state === 'input-streaming' || state === 'input-available') {
    return null
  }

  return (
    <ConfirmationContext value={value}>
      <Alert className={cn('flex flex-col gap-2', className)} data-slot="confirmation" {...props} />
    </ConfirmationContext>
  )
}

export type ConfirmationTitleProps = React.ComponentProps<typeof AlertDescription>

export function ConfirmationTitle({
  className,
  ...props
}: ConfirmationTitleProps): React.ReactElement {
  return <AlertDescription className={cn('inline', className)} {...props} />
}

/** Shown while the answer is waited for. */
export function ConfirmationRequest({ children }: { children?: React.ReactNode }): React.ReactNode {
  const { state } = useConfirmation()
  return state === 'approval-requested' ? children : null
}

/** Shown once the call was approved. */
export function ConfirmationAccepted({
  children,
}: {
  children?: React.ReactNode
}): React.ReactNode {
  const { approval, state } = useConfirmation()
  const answered =
    state === 'approval-responded' || state === 'output-denied' || state === 'output-available'
  return approval?.approved && answered ? children : null
}

/** Shown once the call was denied. */
export function ConfirmationRejected({
  children,
}: {
  children?: React.ReactNode
}): React.ReactNode {
  const { approval, state } = useConfirmation()
  const answered =
    state === 'approval-responded' || state === 'output-denied' || state === 'output-available'
  return approval?.approved === false && answered ? children : null
}

export type ConfirmationActionsProps = React.ComponentProps<'div'>

/** The buttons. Shown while the answer is waited for. */
export function ConfirmationActions({
  className,
  ...props
}: ConfirmationActionsProps): React.ReactElement | null {
  const { state } = useConfirmation()

  if (state !== 'approval-requested') {
    return null
  }

  return (
    <div
      className={cn('flex items-center justify-end gap-2 self-end', className)}
      data-slot="confirmation-actions"
      {...props}
    />
  )
}

export type ConfirmationActionProps = React.ComponentProps<typeof Button>

export function ConfirmationAction(props: ConfirmationActionProps): React.ReactElement {
  return <Button size="xs" type="button" {...props} />
}
