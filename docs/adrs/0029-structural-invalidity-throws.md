# 0029. Structural invalidity throws; the defect channel is for I/O only

- Status: Accepted
- Date: 2026-07-22

## Context

It is easy to route a malformed tree — a zone within a zone ([[0026]]) — to the `onDefect`
side-channel ([[0017]]) alongside a bad row value. That conflates two failures with opposite
handling. A malformed tree is a bug in the author's code; a bad row is a fact about fetched
data.

## Decision

The throw-versus-defect choice is made by category, following [[0014]]'s strict-authoring,
lenient-rendering split. Structural and authoring invalidity — a nested zone, a misused
builder, a missing required part, more than one bar slot ([[0028]]) — always throws, at
compose or emit, as a branded error. Composition cannot proceed with an invalid tree, and
the developer must fix code. Runtime data defects — a malformed row, a missing key — go to
`onDefect` ([[0017]]), because one bad value must not fell the page.

The defect channel therefore never adjudicates whether a tree is structurally legal; that is
decided as the tree is composed, and it fails loud. This is already the stance where an
unregistered coercion kind throws rather than defecting ([[0019]]): a registration gap is
authoring, not data.

## Consequences

- Authoring mistakes surface immediately and unmissably, as branded errors defined in one
  place, not as collected notifications.
- `onDefect` stays a pure I/O channel; reading it never tells whether the view was built
  correctly.
- The category, not the severity, decides the mechanism: a structural problem throws even
  when it seems minor, and a data problem defects even when it seems serious.
