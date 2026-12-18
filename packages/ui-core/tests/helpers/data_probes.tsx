import type { Slot, ViewTargetAddress, ZoneNode } from '@usebacklit/protocol'
import type React from 'react'
import { useState } from 'react'

import {
  useRefresh,
  useRouter,
  useView,
  useViewAddress,
  useZone,
  useZoneRequestStatus,
  type ContentResult,
  type RefreshTarget,
} from '../../src/main.ts'
import type { CardNode, NoteNode } from './test_server.ts'

const NO_LINKS: string[] = []

/** Shows the state, `slow` and the error of a view or a zone named `name`. */
function Status({ name, result }: { name: string; result: ContentResult }) {
  return (
    <>
      <p>
        {name} state: {result.state}
      </p>
      <p>
        {name} slow: {result.slow ? 'yes' : 'no'}
      </p>
      <p>
        {name} error: {JSON.stringify(result.error)}
      </p>
    </>
  )
}

/** Shows each note, card and zone of `content`. */
export function ContentProbe({ content }: { content: Slot }): React.ReactElement {
  const nodes = content as (ZoneNode | NoteNode | CardNode)[]
  return (
    <>
      {nodes.map((node) =>
        node.kind === 'zone' ? (
          <ZoneProbe key={node.id} node={node} />
        ) : node.kind === 'card' ? (
          <div key={node.title}>
            <ContentProbe content={node.slots.content} />
          </div>
        ) : (
          <p key={node.text}>{node.text}</p>
        )
      )}
    </>
  )
}

/** Shows what `useZone` gives, with a button that refreshes the zone. */
function ZoneProbe({ node }: { node: ZoneNode }) {
  const result = useZone(node)
  const refresh = useRefresh()
  return (
    <section aria-label={node.id}>
      <button type="button" onClick={() => void refresh({ zones: [node.id] })}>
        Refresh {node.id}
      </button>
      <Status name={node.id} result={result} />
      <ContentProbe content={result.content} />
    </section>
  )
}

/**
 * Shows what `useView` gives for the address of the location, with a link to
 * each path of `links`, and a button that refreshes the views.
 */
export function ViewProbe({ links = NO_LINKS }: { links?: string[] }): React.ReactElement {
  const result = useView(useViewAddress())
  const { Link } = useRouter()
  const refresh = useRefresh()
  return (
    <section aria-label="View">
      {links.map((to) => (
        <Link key={to} to={to}>
          Go to {to}
        </Link>
      ))}
      <button type="button" onClick={() => void refresh()}>
        Refresh view
      </button>
      <Status name="view" result={result} />
      <ContentProbe content={result.content} />
    </section>
  )
}

/** Shows what `useView` gives for a fixed `address`, under `name`. */
export function FixedViewProbe({
  name,
  address,
}: {
  name: string
  address: ViewTargetAddress
}): React.ReactElement {
  const result = useView(address)
  return (
    <section aria-label={name}>
      <Status name={name} result={result} />
      <ContentProbe content={result.content} />
    </section>
  )
}

/**
 * A button that calls `useRefresh()` with `target` on click and shows whether
 * the refresh promise is idle, pending or done.
 */
export function RefreshButton({
  label,
  target,
}: {
  label: string
  target?: RefreshTarget
}): React.ReactElement {
  const refresh = useRefresh()
  const [pendingRefreshCount, setPendingRefreshCount] = useState(0)
  const [completedRefreshCount, setCompletedRefreshCount] = useState(0)

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setPendingRefreshCount((count) => count + 1)
          void refresh(target).then(() => {
            setPendingRefreshCount((count) => count - 1)
            setCompletedRefreshCount((count) => count + 1)
          })
        }}
      >
        {label}
      </button>
      <p>
        {label} status:{' '}
        {pendingRefreshCount > 0 ? 'pending' : completedRefreshCount > 0 ? 'done' : 'idle'}
      </p>
    </div>
  )
}

/** Shows what `useZoneRequestStatus` gives for the current view's content. */
export function ZoneRequestStatusViewProbe({
  links = NO_LINKS,
  shouldIncludeContent = true,
}: {
  links?: string[]
  shouldIncludeContent?: boolean
} = {}): React.ReactElement {
  const view = useView(useViewAddress())
  const { Link } = useRouter()
  const zoneRequestStatus = useZoneRequestStatus(shouldIncludeContent ? view.content : [])

  return (
    <section aria-label="Zone request status">
      {links.map((to) => (
        <Link key={to} to={to}>
          Go to {to}
        </Link>
      ))}
      <p>failed zone IDs: {JSON.stringify(zoneRequestStatus.failedZoneIds)}</p>
      <p>slow zone: {zoneRequestStatus.hasSlowZone ? 'yes' : 'no'}</p>
      <ContentProbe content={view.content} />
    </section>
  )
}
