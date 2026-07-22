# 0030. A block is authored as overridable parts

- Status: Accepted
- Date: 2026-07-22

## Context

[[0020]] resolves blocks and primitives from a registry, so a host can swap a whole block
for a node kind. But swapping is coarse: the table block began as one component that did
three things — built its data model, rendered its markup, and rendered each field cell. A
host that wanted a differently-styled table but the same model and the same registry-backed
cells had no seam short of forking the entire block and its logic.

The three things are not equally reusable. The **state** (the TanStack model built from the
node) and the **cell** (registry resolution by field kind, [[0020]]) are the parts a host
wants to keep. The **markup** is the part a host rewrites — it is the reason to override at
all. Abstracting the markup buys nothing: an override replaces it wholesale.

## Decision

A block is authored as parts that its component assembles:

- a **state** hook — `use<Block>Model(node)` — that builds and returns the data model;
- a **cell** — `FieldCell` — that resolves a field's primitive from the registry and renders
  it;
- the **block component**, which calls the hook, renders the markup inline, and is the last
  declaration in the file.

State and cell are exported; markup is not extracted. A host overrides a block by importing
its parts (`useTableModel`, `FieldCell`) and writing new markup around them, not by forking
the block.

Each tier gets its own subpath: `@backlit/ui/blocks` and `@backlit/ui/primitives` export the
parts and their built-in registries; the package root exports only the host wiring
(`BacklitProvider`, `BacklitNode`, `useBacklit`). Blocks mirror primitives file-for-file — a
directory of parts, a `registry.ts`, and a `main.ts` barrel — so the two tiers are learned
once.

## Consequences

- Overriding a block is import-and-reassemble, not fork. The common case — reskinning — reuses
  the model and the registry-backed cells untouched.
- Markup is intentionally not a reuse seam; a host that keeps the markup does not override the
  block at all, and one that changes it writes it anew. There is no `TableLayout` component.
- Every future block follows the same shape: a `use<Block>Model` hook, a cell, an assembling
  component, exported from `@backlit/ui/blocks`.
- The parts obey the package's file conventions — prop types live in `types.ts`, the exported
  component is last, barrels re-export with `export *` so a new part surfaces without editing
  the barrel.
- Fine-grained cell overriding remains a registry concern, not a block concern: a host changes
  how a field looks by registering a primitive ([[0020]]), so `FieldCell` rarely needs
  replacing even when the markup does.
