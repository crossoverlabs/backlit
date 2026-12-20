/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { ErrorState, Icon } from '@usebacklit/design-system'
import { type RequestError, useHomePath, useRouter } from '@usebacklit/ui-core'
import type React from 'react'

function NotFoundViewError({ message }: { message: string | undefined }): React.ReactElement {
  const { Link } = useRouter()
  const homePath = useHomePath()

  return (
    <ErrorState
      icon={<Icon name="not-found" />}
      title="Page not found"
      description={
        message !== undefined && message !== ''
          ? message
          : 'The page you asked for does not exist or has moved.'
      }
      meta="404"
      action={<Link to={homePath}>Go to home</Link>}
    />
  )
}

function OfflineViewError({ onRetry }: { onRetry: () => void }): React.ReactElement {
  return (
    <ErrorState
      icon={<Icon name="offline" />}
      title="Cannot reach the server"
      description="Check your connection and try again."
      meta="No response"
      action={
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      }
    />
  )
}

function FailedViewError({
  status,
  message,
  onRetry,
}: {
  status: number
  message: string | undefined
  onRetry: () => void
}): React.ReactElement {
  return (
    <ErrorState
      icon={<Icon name="warning" />}
      title="This page did not load"
      description={
        message !== undefined && message !== ''
          ? message
          : 'The server returned an unexpected error.'
      }
      meta={String(status)}
      action={
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      }
    />
  )
}

/** Chooses the full-area error state for a view whose first load failed. */
export function ViewError({
  error,
  onRetry,
}: {
  error: RequestError
  onRetry: () => void
}): React.ReactElement {
  if (error.status === 404) {
    return <NotFoundViewError message={error.message} />
  }
  if (error.status === 0) {
    return <OfflineViewError onRetry={onRetry} />
  }
  return <FailedViewError status={error.status} message={error.message} onRetry={onRetry} />
}
