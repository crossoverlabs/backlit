/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FileQuestionIcon } from 'lucide-react'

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
import { BacklitNode } from '../node.tsx'

/**
 * The page: fetches one view by its address and renders it — a spinner while
 * it loads, a message if it fails, a not-found if no such address exists. The
 * spinner is a plain one because nothing is known about the view's layout
 * until it arrives.
 *
 * The address is passed in rather than read from the URL: the host's route
 * that matched already holds it, and how an address serializes into a URL is
 * the host's business ([[0094]]) — this page never sees a path. `params` is
 * the ordered tail the route captured, forwarded blind.
 */
export function BacklitViewPage({
  resource,
  view,
  params,
}: {
  resource: string
  view: string
  params?: string[]
}) {
  const query = useView(resource, view, params)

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
  if (query.data === null) {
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

  // Content is stacked in the order it arrived, and the spacing between items is
  // set here. Anything that needs a different arrangement says so by being a
  // node that groups its own children — nothing here inspects what it renders.
  //
  // The view's title and the line under it are drawn by the shell, not here, so
  // they hold still while this scrolls.
  return (
    <div className="flex flex-col gap-8">
      {query.data.slots.content.map((block, index) => {
        // Content order is fixed per view and blocks carry no id, so the index
        // is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={block} />
      })}
    </div>
  )
}
