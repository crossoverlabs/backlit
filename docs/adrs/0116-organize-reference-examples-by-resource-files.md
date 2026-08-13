# 0116. Organize reference examples by resource files

- Status: Accepted; amends [[0114]]
- Date: 2026-08-13

## Context

ADR 0114 made each reference example runnable. Some examples need more than one
resource. If one file contains two resources, the resource boundary is not clear.
The displayed source is also harder to understand.

The docs must load example files without a manual catalogue. The SDK usage view
must show which resource file the reader views. This must also apply when an
example has only one file.

## Decision

Store each example in a directory under `apps/docs/examples`. The `path` property
of `BacklitExample` identifies this directory.

Put each resource in its own TypeScript file. Name the file after the resource
passed to `defineResource`. For example, put `defineResource('orders', ...)` in
`orders.ts`.

One file exports the primary resource as its default export. Other files use named
exports. `ExamplesCollection` discovers all TypeScript files in the directory. It
uses the default export to identify the primary resource. Do not maintain an
example catalogue.

The SDK usage view always shows a local file sidebar. It lists each resource file,
also when the example has only one file. A file selection applies to one
`BacklitExample` instance. It does not change another instance.

## Consequences

- A reader can see each resource boundary.
- A multi-resource example does not combine resources in one file.
- A resource rename requires a file rename.
- A missing default resource causes the docs load or build to fail.
- A new resource file does not require a catalogue update.
- ADR 0114 still defines example execution and protocol derivation. This ADR
  replaces only its single-module source layout.
