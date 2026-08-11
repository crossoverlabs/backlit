# 0084. Let remappers normalize and renderers format

- Status: Accepted; [[0097]] restates the related-record rule with declared keys
- Date: 2026-08-03

## Context

Remapped values now enter both displays and form controls. A formatted display string can be invalid as form input. For example, `$1,234` must not become the value that a numeric input submits.

## Decision

A remapper returns the canonical protocol value for a field kind. It normalizes representation but does not format presentation.

Examples:

- `"1234.50"` can become `1234.5`.
- A `Date` can become an ISO string.
- `'Y'` can become `true`.
- A remapper must not produce currency symbols, percentages, relative dates, or masked text.

Display and input formatting can differ only in the renderer. Both use the same canonical value and field hints.

If a semantic value needs a different canonical encoding, create a new field kind. For example, a calendar date is different from a timestamp.

Input-to-action transformation belongs to the action schema, not the remapper.

## Consequences

- Remapper documentation must state this restriction at registration APIs.
- Machine consumers receive canonical values and formatting hints.
- Each renderer implements its own presentation formatting.
- `remapData` and `remapFormInput` use the same remapper registry with different read rules.
- Form input passes undeclared initial keys through as submission data.
