# 0075. Keep kind registries open and node definitions closed

- Status: Accepted
- Date: 2026-07-29

## Context

Extensions must add new kinds. They must not add private properties or methods to an existing kind that other renderers cannot understand.

## Decision

A host can add a kind. It cannot add properties, slots, or builder methods to an existing kind.

Enforce this with declaration forms:

- Node definitions are TypeScript `type` aliases. They do not support declaration merging.
- Kind registries are TypeScript `interface` declarations. Extensions can merge new members into them.
- Field and widget factories support macros.
- Individual block builders do not support macros.

Every renderer must understand each property of an existing node. A new kind does not require existing renderers to change because they can use registry fallbacks.

Register a general block in `Blocks`. Register a widget in `Widgets` when it can also occur in a widget group.

## Consequences

- A node declared as an `interface` is an error in this design.
- A new property on a built-in node needs a protocol decision.
- A host can create a separate custom kind instead.
- Slot restrictions use named families, not per-call settings.
- Replacing a built-in renderer through extension merge order remains open.
