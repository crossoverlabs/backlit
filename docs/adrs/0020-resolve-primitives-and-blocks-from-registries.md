# 0020. Resolve primitives and blocks from registries

- Status: Accepted
- Date: 2026-07-21

## Context

All blocks must display and edit the same field kinds. A host must be able to replace a
field component without changing a block.

## Decision

The renderer uses global registries through `BacklitProvider`:

- one primitive for each field kind and display or input target
- one block component for each node kind

Primitive keys use names such as `textDisplay` and `enumInput`. Host overrides are
partial maps merged over the built-in components.

A primitive receives its parent block as an opaque component reference. The protocol
does not control display behavior.

## Consequences

- All blocks use the same field components.
- A host-added field kind can add its own primitives.
- A missing primitive uses a fallback and logs one warning.
- Input primitives use the same registry when forms are implemented.
