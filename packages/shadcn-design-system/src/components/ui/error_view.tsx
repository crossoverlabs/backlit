import * as React from 'react'

import { Button } from './button.tsx'
import { CodeBlock } from './code_block.tsx'
import { CopyButton } from './copy_button.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * An error as the server sends it. `stack` is the raw stack in one string.
 * An error can hold other errors: one through `cause`, and many through
 * `errors`, as an `AggregateError` does. Both nest to any depth.
 */
type ErrorValue = {
  name: string
  message: string
  stack?: string | undefined
  cause?: ErrorValue | undefined
  errors?: ErrorValue[] | undefined
}

/** The stack shows this many lines until the person asks for all of them. */
const STACK_LINES = 8

/** The most causes the view shows in one chain. */
const MAX_CAUSES = 5

/** The most errors the view shows from one group. */
const MAX_CHILDREN = 10

/** The most levels of groups the view shows. */
const MAX_DEPTH = 3

/**
 * The complete error as text, for the clipboard. Each error gives its stack,
 * or its name and message when it has no stack. A cause follows on a
 * "Caused by:" line, and each error of a group on an `[errors][i]:` line,
 * indented one level. An error that holds itself, through any path, prints
 * as "[Circular]" at that point, so a loop cannot run forever. An error that
 * appears twice on separate paths prints in full both times.
 */
function getErrorText(error: ErrorValue, path: Set<ErrorValue> = new Set()): string {
  if (path.has(error)) {
    return '[Circular]'
  }

  const inside = new Set(path).add(error)
  const parts = [error.stack ?? `${error.name}: ${error.message}`]

  if (error.cause !== undefined) {
    parts.push(`Caused by: ${getErrorText(error.cause, inside)}`)
  }

  error.errors?.forEach((child, index) => {
    const text = getErrorText(child, inside).replaceAll('\n', '\n  ')
    parts.push(`  [errors][${index}]: ${text}`)
  })

  return parts.join('\n')
}

/**
 * Counts the causes from `error` to the end of its chain. The count stops at
 * an error the chain already holds, so a loop cannot run forever.
 */
function countCauses(error: ErrorValue | undefined, chain: Set<ErrorValue>): number {
  const seen = new Set(chain)
  let count = 0
  let current = error

  while (current !== undefined && !seen.has(current)) {
    seen.add(current)
    count += 1
    current = current.cause
  }

  return count
}

function ErrorLine({ error }: { error: ErrorValue }) {
  return (
    <span data-slot="error-view-line" className="min-w-0 wrap-anywhere">
      <span className="font-semibold text-destructive-foreground">{error.name}</span>{' '}
      <span className="text-foreground">{error.message}</span>
    </span>
  )
}

function ErrorLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] leading-4 font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </span>
  )
}

function SameError({ label }: { label: string | undefined }) {
  return (
    <span className="text-muted-foreground italic">
      {label === undefined ? 'Same error as above' : `Same error as ${label}`}
    </span>
  )
}

/**
 * One cause, then the rest of the chain after it: "Caused by", the name and
 * the message, with no stack. Past the limit, the chain shows how many
 * causes are left. A cause that the view already shows, or that the chain
 * already holds, reads "Same error as …" and ends the chain.
 */
function ErrorCause({
  cause,
  position,
  chain,
  shown,
}: {
  cause: ErrorValue
  position: number
  chain: Set<ErrorValue>
  shown: Map<ErrorValue, string>
}) {
  if (shown.has(cause) || chain.has(cause)) {
    return (
      <div data-slot="error-view-cause" className="flex min-w-0 flex-col">
        <ErrorLabel>Caused by</ErrorLabel>
        <SameError label={shown.get(cause)} />
      </div>
    )
  }

  if (position > MAX_CAUSES) {
    const rest = countCauses(cause, chain)
    return (
      <span className="text-xs text-muted-foreground">
        And {rest} more {rest === 1 ? 'cause' : 'causes'}
      </span>
    )
  }

  return (
    <>
      <div data-slot="error-view-cause" className="flex min-w-0 flex-col">
        <ErrorLabel>Caused by</ErrorLabel>
        <ErrorLine error={cause} />
      </div>
      {cause.cause === undefined ? null : (
        <ErrorCause
          cause={cause.cause}
          position={position + 1}
          chain={new Set(chain).add(cause)}
          shown={shown}
        />
      )}
    </>
  )
}

/** The causes of an error, outermost first. */
function ErrorCauses({ error, shown }: { error: ErrorValue; shown: Map<ErrorValue, string> }) {
  return error.cause === undefined ? null : (
    <ErrorCause cause={error.cause} position={1} chain={new Set([error])} shown={shown} />
  )
}

/**
 * The errors of a group, numbered. Each one shows its name and message, then
 * its own causes and its own group, one level in. Past the depth limit a
 * group shows only how many errors it holds.
 */
function ErrorChildren({
  error,
  prefix,
  depth,
  shown,
}: {
  error: ErrorValue
  prefix: string
  depth: number
  shown: Map<ErrorValue, string>
}) {
  const children = error.errors ?? []
  const rest = children.length - MAX_CHILDREN

  if (depth > MAX_DEPTH) {
    return (
      <span className="text-xs text-muted-foreground">
        {children.length} nested {children.length === 1 ? 'error' : 'errors'}
      </span>
    )
  }

  return (
    <ol data-slot="error-view-children" className="m-0 flex list-none flex-col gap-2 p-0">
      {children.slice(0, MAX_CHILDREN).map((child, index) => {
        const label = `${prefix}${index + 1}`
        const repeat = shown.get(child)

        if (repeat === undefined) {
          shown.set(child, label)
        }

        return (
          <li
            key={label}
            data-slot="error-view-child"
            className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-1.5"
          >
            <span className="text-xs leading-5 text-muted-foreground tabular-nums">{label}</span>
            {repeat === undefined ? (
              <div className="flex min-w-0 flex-col gap-1">
                <ErrorLine error={child} />
                {child.cause !== undefined || (child.errors?.length ?? 0) > 0 ? (
                  <div className="flex min-w-0 flex-col gap-1 border-l ps-3">
                    <ErrorCauses error={child} shown={shown} />
                    {(child.errors?.length ?? 0) > 0 ? (
                      <ErrorChildren
                        error={child}
                        prefix={`${label}.`}
                        depth={depth + 1}
                        shown={shown}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <SameError label={repeat} />
            )}
          </li>
        )
      })}
      {rest > 0 ? (
        <li className="ps-[2.375rem] text-xs text-muted-foreground">
          And {rest} more {rest === 1 ? 'error' : 'errors'}
        </li>
      ) : null}
    </ol>
  )
}

/**
 * The value of an error field.
 *
 * The view has no surface of its own: the author places the field in a
 * panel, in a description list or on the page, and that place gives the
 * surface.
 *
 * - The thrown error shows its name and its message in the destructive
 *   colour, then its stack as raw text. The view never parses the frames.
 *   The stack shows 8 lines, then "Show all N lines".
 * - Its causes follow as one flat list, outermost first. Each shows "Caused
 *   by", the name and the message.
 * - The errors of a group follow as a numbered list. Each shows its name and
 *   its message, then its own causes and its own group, one level in.
 * - Nested errors never show a stack. Copy gives the complete error, with
 *   every stack, for the tools of the person.
 *
 * The view shows at most 5 causes in a chain, 10 errors of a group and 3
 * levels of groups. An error that the view already shows reads "Same error
 * as 1", so a loop in the causes stops.
 */
function ErrorView({
  error,
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & { error: ErrorValue }) {
  const [expanded, setExpanded] = React.useState(false)
  const lines = error.stack?.split('\n') ?? []
  const clipped = !expanded && lines.length > STACK_LINES
  const shown = new Map<ErrorValue, string>([[error, 'above']])
  const children = error.errors ?? []

  const variantClasses = getVariantClasses('cn-error-view', {})
  const classes = cn('flex min-w-0 flex-col gap-2.5 text-sm', className, variantClasses)

  return (
    <div data-slot="error-view" className={classes} {...props}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-destructive-foreground">{error.name}</span>
          <p className="m-0 font-mono text-xs leading-5 wrap-anywhere whitespace-pre-wrap text-destructive-foreground">
            {error.message}
          </p>
        </div>
        <CopyButton value={getErrorText(error)} label="Copy the error" />
      </div>
      {lines.length > 0 ? (
        <div data-slot="error-view-stack" className="flex flex-col items-start gap-1">
          <CodeBlock className="max-h-none text-muted-foreground">
            {clipped ? lines.slice(0, STACK_LINES).join('\n') : error.stack}
          </CodeBlock>
          {lines.length > STACK_LINES ? (
            <Button
              variant="link"
              size="xs"
              className="h-auto px-0 text-muted-foreground sm:text-xs"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? 'Show fewer lines' : `Show all ${lines.length} lines`}
            </Button>
          ) : null}
        </div>
      ) : null}
      {error.cause !== undefined || children.length > 0 ? (
        <div
          data-slot="error-view-nested"
          className="flex min-w-0 flex-col gap-2 border-l-2 border-destructive/25 ps-3"
        >
          <ErrorCauses error={error} shown={shown} />
          {children.length > 0 ? (
            <>
              <ErrorLabel>
                {children.length} {children.length === 1 ? 'error' : 'errors'}
              </ErrorLabel>
              <ErrorChildren error={error} prefix="" depth={1} shown={shown} />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export { ErrorView, getErrorText }
export type { ErrorValue }
