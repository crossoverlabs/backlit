import type { ZoneNode } from '@usebacklit/protocol'

import {
  useRefresh,
  useRequestState,
  useView,
  useViewAddress,
  useZone,
  ZoneScope,
} from '../../src/main.ts'

type TestNode = ZoneNode | { kind: 'note'; text: string }

/** Render a zone and its nested zones inside `ZoneScope` for hook tests. */
export function TestZone({ node }: { node: ZoneNode }) {
  const zone = useZone(node)
  return (
    <ZoneScope id={node.id}>
      {(zone.content as unknown as TestNode[]).map((child) => {
        if (child.kind === 'zone') {
          return <TestZone key={child.id} node={child} />
        }
        return <p key={child.text}>{child.text}</p>
      })}
    </ZoneScope>
  )
}

/** Button that calls `useRefresh` for either the current view or named zone IDs. */
export function RefreshButton({ label, zones }: { label: string; zones?: string[] }) {
  const refresh = useRefresh()
  return (
    <button
      type="button"
      onClick={() => void (zones === undefined ? refresh() : refresh({ zones }))}
    >
      {label}
    </button>
  )
}

/** Render every top-level zone in the current view's content. */
export function TestViewZones() {
  const view = useView(useViewAddress())
  return (
    <>
      {(view.content as unknown as TestNode[]).map((child) =>
        child.kind === 'zone' ? <TestZone key={child.id} node={child} /> : null
      )}
    </>
  )
}

/** Display the current `useRequestState()` value for scope tests. */
export function ScopeStateProbe({ label }: { label: string }) {
  const state = useRequestState()
  return <output data-probe={label}>{state}</output>
}
