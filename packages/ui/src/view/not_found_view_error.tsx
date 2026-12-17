/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { ErrorState, Icon } from '@usebacklit/design-system'
import { useManifest, useRouter } from '@usebacklit/ui-core'
import type React from 'react'
import { use } from 'react'

import { BasePathContext } from '../context.ts'

/** Full-area 404 error state with a link back to the manifest's home view. */
export function NotFoundViewError({
  message,
}: {
  message: string | undefined
}): React.ReactElement {
  const { Link } = useRouter()
  const { manifest } = useManifest()
  const basePath = use(BasePathContext)
  const base = basePath.replace(/\/+$/, '')
  const homePath =
    manifest === null
      ? base === ''
        ? '/'
        : base
      : [
          base,
          encodeURIComponent(manifest.home.resource),
          encodeURIComponent(manifest.home.view),
        ].join('/')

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
