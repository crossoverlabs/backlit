/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { Alert, AlertDescription, AlertTitle } from '@backlit/design-system'

import { useZone } from '../hooks.ts'
import { BacklitNode } from '../node.tsx'
import { BacklitRedirect } from '../elements/redirect.tsx'
import type { ZoneNode } from '@backlit/contract'

/**
 * The fallback a zone renders from an error response, inside its own region,
 * replacing its content ([[0107]]). The state words itself from the status;
 * the wording is placeholder until the UI-states rules are decided.
 */
function ZoneFallback({ status }: { status: number }) {
  if (status === 401 || status === 403) {
    return (
      <Alert variant="error">
        <AlertTitle>No access</AlertTitle>
        <AlertDescription>You do not have access to this content.</AlertDescription>
      </Alert>
    )
  }

  return (
    <Alert variant="error">
      <AlertTitle>This content could not be loaded</AlertTitle>
      <AlertDescription>
        {status === 404 ? 'This content does not exist.' : 'The request failed.'}
      </AlertDescription>
    </Alert>
  )
}

/**
 * Renders a `zone` node: the part of a page that can reload on its own.
 *
 * It draws nothing itself and adds no wrapper element, so its content sits
 * exactly where the zone does. Giving a region a heading is a section's job, not
 * a zone's.
 *
 * This is the only node component that fetches, which is the point of a zone:
 * refreshing one reloads just this part of the page. Its content comes from the
 * cache, already filled in by the response that delivered the whole view, so no
 * request is made until it is refreshed. Everything below it renders purely
 * from the response it returns — an error response renders as the zone's
 * fallback state, in its own region ([[0107]]), and a redirect response
 * navigates while the spinner holds that region: the partial ran the view
 * resolver, so the zone answers what the view would.
 */
export function ZoneBlock({ node }: { node: ZoneNode }): React.ReactElement {
  const zone = useZone(node)

  if (zone.kind === 'error') {
    return <ZoneFallback status={zone.status} />
  }

  if (zone.kind === 'redirect') {
    return <BacklitRedirect response={zone} />
  }

  // A success response without its node is a protocol violation ([[0100]]),
  // rendered as the failure it is.
  if (zone.node === undefined) {
    return <ZoneFallback status={500} />
  }

  return (
    <>
      {zone.node.slots.content.map((child, index) => {
        // A zone's content is fixed per response and blocks carry no id, so the
        // index is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={child} />
      })}
    </>
  )
}
