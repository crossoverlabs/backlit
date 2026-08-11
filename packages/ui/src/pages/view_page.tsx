/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useEffect } from 'react'
import { FileQuestionIcon, LockIcon } from 'lucide-react'
import type { ErrorResponse, RedirectResponse } from '@backlit/contract'

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Spinner,
} from '@backlit/design-system'

import { useView } from '../hooks.ts'
import { useBacklit } from '../context.ts'
import { BacklitNode } from '../node.tsx'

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
            <FileQuestionIcon />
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
            <LockIcon />
          </EmptyMedia>
          <EmptyTitle>No access</EmptyTitle>
          <EmptyDescription>You do not have access to this view.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <Alert variant="error">
      <AlertTitle>This view could not be loaded</AlertTitle>
      <AlertDescription>The request failed.</AlertDescription>
    </Alert>
  )
}

/**
 * Follows a redirect response ([[0107]]): a view target navigates in the app,
 * a URL target leaves it. Navigation is a side effect, so it runs from an
 * effect while a spinner holds the content area.
 */
function ViewRedirect({ response }: { response: RedirectResponse }) {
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
      <Alert variant="error">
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
    return <ViewRedirect response={response} />
  }

  // A success response without its node is a protocol violation ([[0100]]),
  // rendered as the failure it is.
  const node = response.node
  if (node === undefined) {
    return (
      <Alert variant="error">
        <AlertTitle>This view could not be loaded</AlertTitle>
        <AlertDescription>The response carried no view.</AlertDescription>
      </Alert>
    )
  }

  // Content is stacked in the order it arrived, and the spacing between items is
  // set here. Anything that needs a different arrangement says so by being a
  // node that groups its own children — nothing here inspects what it renders.
  //
  // The view's title and the line under it are drawn by the shell, not here, so
  // they hold still while this scrolls.
  return (
    <div className="flex flex-col gap-8">
      {node.slots.content.map((block, index) => {
        // Content order is fixed per view and blocks carry no id, so the index
        // is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={block} />
      })}
    </div>
  )
}
