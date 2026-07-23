# 0040. The UI is composed entirely of coss components

- Status: Accepted; sourcing amended by [[0047]] (2026-07-23)
- Date: 2026-07-22

## Context

The renderer already borrows its visuals from coss ui: `badge` and `table` were copied into the
package per coss's copy-paste model, and blocks are assembled from them ([[0030]]). But the app
shell — navigation, layout, and the pending, error and not-found states a view passes through —
began as raw markup: bare elements with ad-hoc classes, authored alongside the coss-rendered
content rather than from it.

Two visual bases in one product read as two products. A hand-rolled shell next to coss-rendered
blocks looks exactly like what it is.

## Decision

Every rendered element in Backlit's UI is a coss component. No raw HTML elements, no one-off
components, no ad-hoc class markup — in the renderer and in the app shell alike. coss components
are copied from coss.com/ui per its copy-paste model into the package's component directory,
built on the same foundation as the ones already there: `cva`, `@base-ui/react`'s `useRender`,
the `cn` helper, `data-slot` attributes and the Tailwind design tokens.

When a needed component is not yet in the repo, a coss-style component is built first — matching
those conventions — and only then composed. A raw element is never the answer, not even as a
placeholder.

## Consequences

- The whole product reads as one design system; the shell cannot drift from the blocks.
- Adding UI carries a gate: the coss component is sourced or built before anything renders,
  rather than raw markup landing first and being cleaned up later.
- Faithfulness comes from the copy-paste model where coss ui has the component; where it does
  not, an authored component holds to the same conventions, so the seam does not show.
- This extends to the whole UI what blocks and primitives already assume ([[0030]], [[0020]]):
  the renderer resolves and assembles coss parts, never bare elements.

## Amendment (2026-07-23)

The decision stands — every rendered element is a coss component — but the sourcing has moved. coss
no longer lives in `@backlit/ui`'s own component directory; it is its own package, `@backlit/design-system`,
which `@backlit/ui` depends on ([[0047]]). "Copied into the package's component directory" now means
copied into the design-system package; everything else here holds unchanged.
