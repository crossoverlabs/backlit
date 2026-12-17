/**
 * Show a placeholder for a block that has no UI renderer yet.
 */
export default function CaseView({ json }: { json: { kind?: unknown } }) {
  return (
    <p>
      No preview is available for the block kind <code>{String(json.kind)}</code>.
    </p>
  )
}
