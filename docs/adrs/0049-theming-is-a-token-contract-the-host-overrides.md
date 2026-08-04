# 0049. Theming is a design-system token contract the host overrides

- Status: Accepted; the `theme` prop was never built — only the plain-CSS override path shipped
- Date: 2026-07-23

## Context

A host needs to restyle the app to its own brand — its colours, its radius — and have everything
follow: the coss components, Backlit's blocks and primitives, and the host's own shell. The design
system owns the visuals ([[0040]]) and now lives in its own package ([[0047]]), so the theming
surface has to cross the package boundary without any layer reaching into another.

## Decision

Theming is CSS-variable based. The design system owns the token contract: a documented, stable set
of CSS variables — `--background`, `--foreground`, `--primary`, `--border`, `--radius` and the rest
— which is a public API alongside its components. A component reads a token through the cascade, so
it is themed without importing anything; theming is inversion ([[0048]]) expressed in CSS.

The host overrides tokens through a scope Backlit exposes: a `theme` prop on `BacklitApp` writes the
variables onto a wrapper around the app subtree, and the plain-CSS path — setting the same variables
in the host's own stylesheet — works too. An override at the app scope re-themes the coss components,
Backlit's blocks and primitives, and the shell uniformly, across the package boundary, because they
all read the same variables through the same cascade.

This works on one condition, which is therefore a rule: every rendered surface reads only tokens,
never a hardcoded colour. coss already holds to this; Backlit's own blocks and primitives must too.
A hardcoded colour is a token an override cannot reach — a themability defect, not a style choice.

## Consequences

- The host themes through tokens, never a parallel copy of the design system — the continuation of
  [[0042]]'s one-instance, one-theme rule across the package boundary.
- A single token override crosses from host to coss to Backlit for free, because the cascade does not
  care which package rendered a node.
- Dark mode and other schemes keep working through the existing dark variant; an override can be
  scoped per scheme.
- "Everything still works" is guaranteed only while nothing hardcodes a colour, so a raw colour
  outside the token contract is a bug to fix, not a local exception.
