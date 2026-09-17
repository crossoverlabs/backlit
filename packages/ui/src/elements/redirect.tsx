/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useEffect } from 'react'
import type React from 'react'
import type { RedirectResponse } from '@backlit/contract'

import { Empty, Spinner } from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'

/**
 * Follows a redirect response ([[0107]]): a view target navigates in the app,
 * a URL target leaves it. Navigation is a side effect, so it runs from an
 * effect while a spinner holds the region the response came back for — the
 * page's content area, or a zone's own region.
 */
export function BacklitRedirect({ response }: { response: RedirectResponse }): React.ReactElement {
  const { navigate } = useBacklit()

  useEffect(() => {
    if (response.target.kind === 'url') {
      window.location.assign(response.target.url)
      return
    }

    navigate({
      resource: response.target.resource,
      view: response.target.view,
      ...(response.target.args !== undefined && { args: response.target.args }),
    })
  }, [navigate, response])

  return (
    <Empty>
      <Spinner className="size-6 text-muted-foreground" />
    </Empty>
  )
}
