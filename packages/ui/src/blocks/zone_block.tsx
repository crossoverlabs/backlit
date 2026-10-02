/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { Alert, AlertDescription, AlertTitle } from '@backlit/shadcn-design-system'

import { useZone } from '../hooks.ts'
import { useViewAddress } from '../context.ts'
import { BacklitNode } from '../node.tsx'
import { BacklitRedirect } from '../elements/redirect.tsx'
import { PendingScope } from '../elements/pending_scope.tsx'
import { ViewAddressScope } from '../elements/view_address_scope.tsx'
import type { ZoneNode } from '@backlit/contract'

/**
 * The fallback a zone renders from an error response, inside its own region,
 * replacing its content ([[0107]]). The state words itself from the status;
 * the wording is placeholder until the UI-states rules are decided.
 */
function ZoneFallback({ status }: { status: number }) {
  if (status === 401 || status === 403) {
    return (
      <Alert variant="destructive">
        <AlertTitle>No access</AlertTitle>
        <AlertDescription>You do not have access to this content.</AlertDescription>
      </Alert>
    )
  }

  return (
    <Alert variant="destructive">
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
 * request is made until it is refreshed. A refresh goes to the zone's own
 * address ([[0208]]), and a zone inside it is a zone block of its own.
 * Everything below it renders purely from the response it returns — an error
 * response renders as the zone's fallback state, in its own region ([[0107]]),
 * and a redirect response from a middleware navigates while the spinner holds
 * that region.
 */
export function ZoneBlock({ node }: { node: ZoneNode }): React.ReactElement {
  const query = useZone(node)
  const page = useViewAddress()

  // A request that produces no protocol response — the network failed, the
  // body was not one, or it carried no node — is the failure it is, so the
  // zone draws its fallback in its own region ([[0107]]) instead of the
  // content the view seeded it with.
  if (query.isError) {
    return <ZoneFallback status={500} />
  }

  // The cache is seeded before the query first runs, so data exists from the
  // first render on. The node stands in for the type's sake.
  const zone = query.data ?? { kind: 'success', status: 200, node }

  if (zone.kind === 'error') {
    return <ZoneFallback status={zone.status} />
  }

  if (zone.kind === 'redirect') {
    return <BacklitRedirect response={zone} />
  }

  // The zone is a pending scope ([[0186]]): it shows its previous content
  // while a new request runs. The scope adds no element.
  const content = (
    <PendingScope pending={query.isPlaceholderData && query.isFetching}>
      {zone.node.slots.content.map((child, index) => {
        // A zone's content is fixed per response and blocks carry no id, so the
        // index is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={child} />
      })}
    </PendingScope>
  )

  // The zone adds its ID to the address of the view it is drawn in, for the
  // components below it ([[0189]]). A zone is always drawn in a view, so the
  // address is there; without one, the zone adds nothing.
  if (page === undefined) {
    return content
  }

  return (
    <ViewAddressScope resource={page.resource} view={page.view} args={page.args} zone={node.id}>
      {content}
    </ViewAddressScope>
  )
}
