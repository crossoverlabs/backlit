# 0010. Builders produce nodes through a symbol

- Status: Accepted
- Date: 2026-07-17

## Context

The SDK needs type-safe authoring objects and one internal operation that creates a
protocol node.

## Decision

A builder is a class that implements `Nodeable<T>`. The `[TO_NODE]()` symbol method
returns its protocol node.

The symbol keeps node production out of the public fluent API. Create a new builder for
each use. Do not share mutable builders between requests.

## Consequences

- TypeScript checks each builder against its node type.
- Prototype methods are shared between instances.
- Fresh builders cannot leak mutable state between requests.
- Containers produce child nodes through the same symbol.
