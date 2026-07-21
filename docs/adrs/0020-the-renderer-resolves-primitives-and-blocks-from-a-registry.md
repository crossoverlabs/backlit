# 0020. The renderer resolves primitives and blocks from a registry

- Status: Accepted
- Date: 2026-07-21

## Context

The renderer (`@backlit/ui`) began with one block, the table, rendering field values inline
in the cell. But field rendering is the mirror of coercion ([[0019]]): every block — board,
detail, form — displays or edits the same field kinds, and a host must be able to override
how a field looks without forking a block. Rendering a field is a global concern, not a
table's, and it is the renderer's counterpart to the producer's coercion.

## Decision

The renderer resolves two things from a global registry shared through a provider
(`BacklitProvider` / `useBacklit`):

- a **primitive** per field kind and target — `display` (read-only) or `input` (a form
  control) — keyed `${kind}${Target}` (`textDisplay`, `enumDisplay`, …);
- a **block** per node kind.

A block renders a field by looking up its primitive by kind; it never hard-codes field
rendering. Host overrides are partial maps merged over the built-in defaults, so an override
names only what it replaces — the same shape as the remapper's `Partial` merge ([[0016]]).

A primitive is handed its parent block as an opaque component reference, not a semantic
kind. It may compare the reference by identity to adapt, but the registry tells it nothing
more — the renderer, not the protocol, owns display ([[0002]]).

## Consequences

- Every block resolves field rendering the same way; the table is the first consumer, not
  the owner. A new block inherits every field primitive for free.
- A field kind added by a host ([[0018]]) is rendered by registering a primitive under
  `${kind}Display`. A kind with no primitive renders a visible fallback and warns once,
  never throwing in the render path ([[0014]]).
- Overriding a field's look is a renderer concern, resolved locally against the registry,
  and never a rendering forced through the protocol ([[0002]]).
- The two targets, `display` and `input`, are declared now but only `display` has a consumer
  (the table). `input` waits for a form block, at which point its primitives fill the
  `${kind}Input` half of the registry.
- Symmetry with the producer: coercion is the global field primitive at emit ([[0019]]),
  rendering is the global field primitive at display.
