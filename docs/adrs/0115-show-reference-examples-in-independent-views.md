# 0115. Show reference examples in independent views

- Status: Accepted; uses executable examples from [[0114]]
- Date: 2026-08-13

## Context

A reader must understand three parts of one display operation: the SDK authoring code,
the protocol response, and the rendered result. These parts describe the same example,
but showing all of them at the same time makes a reference page difficult to scan.

A reference page also contains many examples. Changing the selected view for one
example must not change the other examples.

## Decision

Each `BacklitExample` uses three tabs:

- `SDK usage`
- `Protocol output`
- `Rendered UI`

Tab state is local to one example. Blume tab synchronization and URL hash state are
disabled for these tabs.

One reference page contains all supported combinations for its SDK concept. Each
combination uses its own runnable example module and its own `BacklitExample` instance.

The rendered UI tab uses `BacklitRenderedExample`. Until the renderer integration is
ready, this component shows a placeholder. It still receives the protocol response so
that the data boundary is already correct.

## Consequences

- A reader can compare the three forms of one example without leaving the page.
- Selecting a tab changes only that example.
- One reference page remains the complete source for all combinations of a concept.
- Renderer integration can replace the placeholder without changing the example files
  or protocol generation.
