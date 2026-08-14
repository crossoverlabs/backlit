# 0084. Let remappers normalize and renderers format

- Status: Accepted; [[0097]] restates the related-record rule with declared keys;
  amended by [[0119]]
- Date: 2026-08-03

## Context

Remapped values enter displays, form controls, and extension roles. A formatted display
string can be invalid as form input. For example, `$1,234` must not become the value that
a numeric input submits.

## Decision

A remapper returns the protocol value for one role and field kind. It prepares the wire
representation but does not apply visual formatting.

Examples:

- `"1234.50"` can become `1234.5`.
- A `Date` can become an ISO string.
- `'Y'` can become `true`.
- A display or input remapper must not produce currency symbols, percentages, relative
  dates, or masked text when the matching primitive can format the canonical value.

Display and input use separate role remappers, even when both return the same canonical
value. A new role can return a different wire shape when that difference is the reason
for the role. For example, a summary remapper can shorten text to an excerpt.

Visual formatting stays in the frontend primitive. The field's variant selects an
optional behavior inside its role and kind.

If a semantic value needs a different canonical encoding, create a new field kind. For example, a calendar date is different from a timestamp.

Input-to-action transformation belongs to the action schema, not the remapper.

## Consequences

- Remapper documentation must state this restriction at registration APIs.
- Machine consumers receive values prepared for the selected roles and their variants.
- Each renderer implements its own presentation formatting.
- `remapDisplayRecord` and `remapFormInitialData` use the same role registry with
  different fallback roles.
- Form input passes undeclared initial keys through as submission data.
