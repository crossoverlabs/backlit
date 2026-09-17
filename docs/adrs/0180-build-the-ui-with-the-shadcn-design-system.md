# 0180. Build the UI with the shadcn design system

- Status: Accepted
- Date: 2026-09-17

## Context

[[0040]] made coss components the one source of rendered UI. [[0047]] moved the
copied components into `@backlit/design-system`. Every block, primitive and
shell part was built from that package.

A second design system, `@backlit/shadcn-design-system`, was then built on
shadcn. It is more polished than the coss set: its components are finished to a
higher standard, and it holds parts that coss does not have. Both packages wrap
Base UI, and both use the same conventions: `cva`, `cn`, `data-slot` and design
tokens. Two design systems in one repository give two sets of components for
the same parts.

## Decision

`@backlit/shadcn-design-system` is the design system of Backlit. Every package
imports its components from it.

`@backlit/design-system` is deleted. The rules of [[0040]] stay in effect and
now apply to the new package: use its components for all rendered UI, add no
direct HTML elements, and build a component in the same conventions when the
design system does not have one.

The stylesheet moves with the components. The design system scans its own
components in its own stylesheet, and `@backlit/ui/styles.css` imports that
file and adds the scan path of the renderer. An application imports
`@backlit/ui/styles.css` and writes no scan path of its own.

The rule of one installed instance ([[0042]]) holds for the new package. The
host and `@backlit/ui` must resolve one copy, because the components hold
React context.

## Consequences

- One design system supplies every part the renderer and the host draw.
- A component that only coss had must be built in the new design system before
  the UI can use it.
- An application changes its stylesheet import to `@backlit/ui/styles.css` and
  its theme import to `@backlit/shadcn-design-system/themes/<name>.css`.
  [[0079]] keeps its rule; only the file names change.
- The dependency stays one-way ([[0048]]): the design system does not depend on
  Backlit.
- An earlier ADR that names a coss component keeps its decision. Read the name
  as the same part in the new design system.
