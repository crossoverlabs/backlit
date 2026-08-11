# 0042. Use one coss instance

- Status: Accepted; mechanism changed by [[0047]] (2026-07-23)
- Date: 2026-07-23

## Context

coss components use React context. Two copies of coss create two context objects that cannot share state.

## Decision

Backlit UI and the host shell use one coss instance. The original mechanism exported coss components from a subpath of `@backlit/ui`. This gave navigation and sidebar components the same context and theme.

## Consequences

- The shell and Backlit components share context state.
- The app uses one theme token set.
- The build must not include separate coss copies.

## Amendment (2026-07-23)

[[0047]] moves coss components to `@backlit/design-system`. It is a shared peer dependency of the host and `@backlit/ui`. The subpath export is removed.
