# 0013. Protocol type names are unprefixed

- Status: Accepted
- Date: 2026-07-17

## Context

A prefix on every contract type — `BacklitTextField`, `BacklitTableNode` — was considered,
to keep names collision-free everywhere they are used. The protocol, being closer to the
wire than to the user, seemed the layer that should carry the ceremony.

## Decision

Protocol types stay unprefixed. Where a real collision arises, disambiguate at the import
site with a namespace import (`import type * as protocol from '@backlit/contract'`), which
is per-file and opt-in.

## Consequences

- The `Node` suffix already disambiguates the types that would otherwise clash
  (`TableNode`, `ViewNode`), so the prefix mostly duplicated work already done.
- `@backlit/ui` is the heaviest consumer of these types; a prefix would have lengthened
  every declaration there to solve a problem that package does not have.
- The prefix would have leaked anyway: `fields.text('email')` returns a contract
  `TextField`, so a user would see `BacklitTextField` on hover — the cost landing exactly
  where the clean names were wanted.
- `Backlit` inside `@backlit/contract` restates the import path. ES modules already scope
  names; the wire format is language-agnostic, but that is a documentation concern, not a
  reason to prefix TypeScript. Prefixing later is a mechanical rename if a real need appears.
