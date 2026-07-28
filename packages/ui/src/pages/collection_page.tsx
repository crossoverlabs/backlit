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
 * The default page for a view: it fetches the named view and renders it, showing
 * a spinner while it loads, a message if it fails, and a not-found if no such
 * view exists. The spinner is a plain one because nothing is known about the
 * view's layout until it arrives.
 *
 * An application renders this from its own route for a resource and a view.
 * Which view to show is passed in rather than read from the URL, because the
 * route that matched already knows — which is also what keeps URLs entirely the
 * application's business. This page never sees a path.
 */
export function BacklitCollectionPage({ resource, view }: { resource: string; view: string }) {
  const query = useView(resource, view)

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

  const { title, description } = query.data

  // Content is stacked in the order it arrived, and the spacing between items is
  // set here. Anything that needs a different arrangement says so by being a
  // node that groups its own children — nothing here inspects what it renders.
  return (
    <div className="flex flex-col gap-8">
      {title || description ? (
        <header className="flex flex-col gap-1">
          {title ? (
            <h1 className="font-heading font-semibold text-2xl text-foreground tracking-tight">
              {title}
            </h1>
          ) : null}
          {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
        </header>
      ) : null}
      {query.data.slots.content.map((block, index) => {
        // Content order is fixed per view and blocks carry no id, so the index
        // is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={block} />
      })}
    </div>
  )
}
