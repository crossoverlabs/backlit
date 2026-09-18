/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ErrorResponse } from '@backlit/contract'

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  Icon,
  EmptyTitle,
  Spinner,
} from '@backlit/shadcn-design-system'

import { useView } from '../hooks.ts'
import { BacklitNode } from '../node.tsx'
import { BacklitRedirect } from '../elements/redirect.tsx'
import { PendingScope } from '../elements/pending_scope.tsx'
import { ViewAddressScope } from '../elements/view_address_scope.tsx'

/**
 * The fallback the page renders from an error response ([[0107]]): the state
 * words itself from the status. The wording is placeholder until the
 * UI-states rules are decided.
 */
function ViewFallback({ response }: { response: ErrorResponse }) {
  if (response.status === 404) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icon name="missing" />
          </EmptyMedia>
          <EmptyTitle>View not found</EmptyTitle>
          <EmptyDescription>This view does not exist.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (response.status === 401 || response.status === 403) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icon name="locked" />
          </EmptyMedia>
          <EmptyTitle>No access</EmptyTitle>
          <EmptyDescription>You do not have access to this view.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <Alert variant="destructive">
      <AlertTitle>This view could not be loaded</AlertTitle>
      <AlertDescription>The request failed.</AlertDescription>
    </Alert>
  )
}

/**
 * The page: fetches one view by its address and renders the response — a
 * spinner while it loads, the view's content on success, its fallback state
 * on an error response ([[0107]]), and a navigation on a redirect. A fetch
 * that produced no protocol response throws into the query's error state,
 * which renders as a failure here; the banner reports it globally.
 *
 * The address is passed in rather than read from the URL: the host's route
 * that matched already holds it, and how an address serializes into a URL is
 * the host's business ([[0094]]) — this page never sees a path. `args` is
 * the ordered tail the route captured, forwarded blind.
 */
export function BacklitViewPage({
  resource,
  view,
  args,
}: {
  resource: string
  view: string
  args?: string[]
}) {
  const query = useView(resource, view, args)

  if (!resource || !view) {
    return null
  }
  if (query.isPending) {
    return (
      <Empty>
        <Spinner className="size-6 text-muted-foreground" />
      </Empty>
    )
  }
  if (query.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>This view could not be loaded</AlertTitle>
        <AlertDescription>Something went wrong while fetching the view.</AlertDescription>
      </Alert>
    )
  }

  const response = query.data

  if (response.kind === 'error') {
    return <ViewFallback response={response} />
  }
  if (response.kind === 'redirect') {
    return <BacklitRedirect response={response} />
  }

  // The request answers with the node or it fails, so the failure above is
  // where a response without one lands ([[0100]]).
  const node = response.node

  // Content is stacked in the order it arrived, and the spacing between items is
  // set here. Anything that needs a different arrangement says so by being a
  // node that groups its own children — nothing here inspects what it renders.
  //
  // The view's title and the line under it are drawn by the shell, not here, so
  // they hold still while this scrolls.
  //
  // The page is a pending scope ([[0186]]): it shows its previous response
  // while a new request runs. A refetch of the same request has no placeholder
  // data, so it is not pending.
  //
  // The content is keyed by the address. A host draws every view through one
  // route component, so a change of address re-renders this page in place,
  // and React keeps the block instances at each position. A form keeps its
  // values from its first render, and a cached response arrives with no
  // spinner in between, so a form of the next view would show the values of
  // the previous one. A new address is a new tree.
  //
  // The page gives its address to the components below it ([[0189]]). A view
  // in a dialog or a drawer is drawn by this page too, so it gives its own.
  return (
    <ViewAddressScope resource={resource} view={view} args={args}>
      <PendingScope pending={query.isPlaceholderData && query.isFetching}>
        <div className="flex flex-col gap-8" key={[resource, view, ...(args ?? [])].join('/')}>
          {node.slots.content.map((block, index) => {
            // Content order is fixed per view and blocks carry no id, so the index
            // is a stable key here.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            return <BacklitNode key={index} node={block} />
          })}
        </div>
      </PendingScope>
    </ViewAddressScope>
  )
}
