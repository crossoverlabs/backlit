# 0114. Generate reference output from runnable examples

- Status: Accepted; example file structure amended by [[0116]] on 2026-08-13
- Date: 2026-08-13

## Context

A reference example must show SDK usage and the protocol response that the SDK
produces. If both values are copied into MDX, they can disagree after an SDK change.
The rendered preview will also need the protocol response, so it must not use a third
source of data.

The documentation build must detect an example that does not compile, does not load,
or does not produce the requested view.

## Decision

Each reference example is a runnable TypeScript module under `apps/docs/examples`.
The module exports one Backlit resource as its default export.

ADR 0116 replaces this single-module file structure. It does not change how the
docs execute an example or derive its protocol output.

The `BacklitExample` component receives two properties:

- `path` identifies the module relative to `apps/docs/examples`.
- `view` identifies the resource view to render.

`ExamplesCollection.load` reads the module source and imports the module.
`ExamplesCollection.render` creates a small Backlit app for the exported resource and
calls the public `App.renderView` method.

One execution supplies all example output:

- The SDK view shows the source file.
- The protocol view serializes the response from `App.renderView`.
- The rendered UI view receives that same response object.

Protocol output is not stored in MDX or in generated files. File, import, type, and
render errors fail the documentation check or build.

Examples must be deterministic. They must not depend on a network, a database, the
current time, or random values. An example that needs data must use fixed local data.

## Consequences

- SDK usage and protocol output cannot drift apart.
- A protocol change updates the reference output through normal execution.
- Each example is checked by TypeScript as part of the documentation app.
- The future UI preview can render the response that already supplies the protocol
  view.
- The example source includes the complete resource setup required to run it.
