/**
 * Shows the result that the UI renders from the protocol JSON of a case. The
 * page shows the SDK code and the JSON in tabs below it.
 */
export default function CaseView({ json }: { json: { kind?: unknown } }) {
  return <p>No `ui` block renders the kind `{String(json.kind)}` yet.</p>
}
