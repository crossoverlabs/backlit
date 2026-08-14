# 0020. Resolve primitives and blocks from registries

- Status: Accepted; amended by [[0119]]
- Date: 2026-07-21

## Context

All blocks must display and edit the same field kinds. A host must be able to replace a
field component without changing a block.

## Decision

The renderer uses global registries through `BacklitProvider`:

- one primitive for each supported field role and kind pair
- one block component for each node kind

Primitive keys use names such as `textDisplay` and `enumInput`. Host overrides are
partial maps merged over the built-in components.

A value primitive receives its field and the value prepared for its role. It does not
receive the source record. An input primitive receives its field and form path.

## Consequences

- All blocks use the same field components.
- A host-added field kind or role can add its own primitives.
- A missing role primitive uses the block's display or input fallback and logs one
  warning.
- Display, input, and extension role primitives use the same registry.
