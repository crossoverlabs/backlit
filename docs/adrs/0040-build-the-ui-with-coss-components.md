# 0040. Build the UI with coss components

- Status: Accepted; component source changed by [[0047]] (2026-07-23); design
  system replaced by [[0180]] (2026-09-17)
- Date: 2026-07-22

## Context

Blocks used coss components, but the app shell used custom elements and classes. This created two visual systems.

## Decision

Use coss components for all rendered UI, including the renderer and app shell. Do not add direct HTML elements, one-use components, or local class conventions.

Copy required components from coss.com/ui. A copied component uses the same conventions: `cva`, `@base-ui/react` `useRender`, `cn`, `data-slot`, and Tailwind design tokens.

If coss does not have a required component, first create a component that uses these conventions. Then use it in the UI.

## Consequences

- The app shell and rendered blocks use one design system.
- UI work includes the required coss component before feature composition.
- Blocks and primitives assemble coss parts, not direct elements.

## Amendment (2026-07-23)

[[0047]] moves copied coss components to `@backlit/design-system`. `@backlit/ui` depends on that package. All other rules remain in effect.

## Amendment (2026-09-17)

[[0180]] replaces coss with `@backlit/shadcn-design-system` and deletes
`@backlit/design-system`. Read "coss component" here as "design-system
component". All other rules remain in effect.
