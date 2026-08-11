# 0050. Keep authored elements separate from protocol blocks

- Status: Accepted
- Date: 2026-07-23

## Context

Blocks and primitives render protocol nodes. App UI such as navigation and context selectors has a fixed React structure but can use server data.

## Decision

Use two UI categories:

- Blocks and primitives are server-driven. Protocol nodes define their structure, and registries resolve them.
- Elements are React components that Backlit authors. They can use server data, but protocol nodes do not define their structure.

Navigation and context selectors are elements. Elements live in `elements/` beside `blocks/` and `primitives/`.

Use this test: Does the protocol define the component structure? If yes, it is a block. If no, it is an element.

## Consequences

- The manifest remains data, not a UI node tree.
- App UI does not enter the block registry.
- Elements do not need a `kind` or fallback entry.
- Elements use design-system components directly.
