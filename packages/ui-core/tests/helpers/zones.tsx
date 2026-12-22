import type { ZoneNode } from '@usebacklit/protocol'

import {
  type RefreshTarget,
  useRefresh,
  useRequestState,
  useView,
  useViewAddress,
  useZone,
  ZoneScope,
} from '../../src/main.ts'

type TestNode = ZoneNode | { kind: 'note'; text: string }

/** Render a zone and its nested zones inside `ZoneScope` for hook tests. */
export function TestZone({ node, label }: { node: ZoneNode; label?: string }) {
  const zone = useZone(node)
  const refresh = useRefresh()
  const content = (
    <>
      {(zone.content as unknown as TestNode[]).map((child, index) => {
        if (child.kind === 'zone') {
          // oxlint-disable-next-line react/no-array-index-key -- a zone node has no wire ID in the protocol, so slot index is its key
          return <TestZone key={index} node={child} />
        }
        return <p key={child.text}>{child.text}</p>
      })}
      {label === undefined ? null : (
        <button type="button" onClick={() => void refresh({ zoneId: zone.id })}>
          Refresh {label}
        </button>
      )}
    </>
  )

  return (
    <ZoneScope id={zone.id} address={node.address} state={zone.state}>
      {label === undefined ? content : <section aria-label={label}>{content}</section>}
    </ZoneScope>
  )
}

/** Button that calls `useRefresh` with an optional refresh target. */
export function RefreshButton({ label, target }: { label: string; target?: RefreshTarget }) {
  const refresh = useRefresh()
  return (
    <button type="button" onClick={() => void refresh(target)}>
      {label}
    </button>
  )
}

/** Render every top-level zone in the current view's content. */
export function TestViewZones() {
  const view = useView(useViewAddress())
  return (
    <>
      {(view.content as unknown as TestNode[]).map((child, index) =>
        child.kind === 'zone' ? (
          // oxlint-disable-next-line react/no-array-index-key -- a zone node has no wire ID in the protocol, so slot index is its key
          <TestZone key={index} node={child} />
        ) : null
      )}
    </>
  )
}

/** Display the current `useRequestState()` value for scope tests. */
export function ScopeStateProbe({ label }: { label: string }) {
  const state = useRequestState()
  return <output data-probe={label}>{state}</output>
}
