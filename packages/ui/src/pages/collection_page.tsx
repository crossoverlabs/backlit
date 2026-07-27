/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useLocation } from '@tanstack/react-router'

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
 * The default collection page a host drops into its `$resource/$view` route. It
 * renders the view addressed by the current URL: it fetches the node, then shows a
 * generic pending state, a not-found, or the view's content blocks. The view's
 * shape is unknown until the node arrives, so the pending state is generic.
 */
export function BacklitCollectionPage() {
  const { pathname } = useLocation()
  const [resource = '', view = ''] = pathname.replace(/^\/+/, '').split('/')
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

  // The view's content stacks in document order, so the page owns the rhythm
  // between blocks. A set that should be laid out any other way says so by being
  // a container ([[0054]]); nothing here reads what a block is.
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
