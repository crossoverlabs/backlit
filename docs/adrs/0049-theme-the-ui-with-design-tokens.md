# 0049. Theme the UI with design tokens

- Status: Accepted; the `theme` property was not implemented
- Date: 2026-07-23

## Context

A host needs to apply brand colors and radius values to design-system components, Backlit UI, and the shell.

## Decision

The design system defines a stable set of CSS variables, such as `--background`, `--foreground`, `--primary`, `--border`, and `--radius`. Components read these tokens through the CSS cascade.

The original decision defined two override methods:

- A `theme` property on `BacklitApp` writes variables on an app wrapper.
- Host CSS sets the same variables.

Only the host CSS method was implemented.

All rendered UI must use tokens. It must not use fixed colors.

## Consequences

- One token change applies across package boundaries.
- Dark mode can use a different token set.
- A fixed color outside the token set is a defect.
- The `theme` property remains unimplemented.
