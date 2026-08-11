# 0017. Report invalid values through `onDefect`

- Status: Accepted
- Date: 2026-07-17

## Context

A missing key, an empty value, and an invalid value are different cases. The renderer
needs safe protocol data. The developer needs information about the invalid value.

## Decision

Use these states:

- Missing key: omit the key.
- Empty value: keep it as `null`.
- Defect: call `onDefect(reason)` and omit the key.

The caller adds location data such as row index and field name. The default reporter logs
a warning and does not throw. A host can install another reporter.

## Consequences

- The renderer treats a missing or invalid value as absent.
- The reporter preserves the reason for developers.
- A custom reporter can collect defects or throw during development.
