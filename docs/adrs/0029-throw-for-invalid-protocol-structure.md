# 0029. Throw for invalid protocol structure

- Status: Accepted; request errors clarified on 2026-08-11
- Date: 2026-07-22

## Context

An invalid protocol tree is an authoring error. Invalid row data is a runtime data error. These errors need different handling.

## Decision

Invalid structure or authoring always throws a branded error during composition or production. Examples include a nested zone, an invalid builder call, a missing required part, and more than one filter bar.

Invalid runtime data uses `onDefect` ([[0017]]). One invalid value must not stop the complete view.

The error category selects the mechanism. Error severity does not select it.

## Consequences

- Authors receive structural errors immediately.
- `onDefect` reports only runtime data errors.
- A missing required registration during authoring throws.
- A request for an unknown zone returns an error response. It does not throw.
