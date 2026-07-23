# 0050. Authored elements are a tier apart from blocks and primitives

- Status: Accepted
- Date: 2026-07-23

## Context

The renderer resolves primitives and blocks from a registry ([[0020]]); primitives, blocks and
hosts are the tiers that turn protocol nodes into UI ([[0026]]). Alongside that content, Backlit's
UI has app chrome — the navigation today, a context switcher and more to come. These raise a
question the SDUI tiers do not answer: is the navigation server-driven — described by the protocol
and resolved into a block — or is it authored React? It reads the manifest ([[0036]]), which is
server data, yet its structure is a fixed component, not something composed from nodes. Left
unnamed, the pull is either to force such chrome into the block tier or to start describing app
chrome as protocol nodes.

## Decision

Backlit's UI splits into two kinds, and they are kept apart. **Blocks and primitives are
server-driven**: their structure is described by the protocol and resolved from a registry
([[0020]], [[0026]]). **Elements are authored**: fixed React components Backlit ships and a host
composes into its shell ([[0041]]) — the navigation, the context switcher. An element may read
server data, but its structure is authored, not node-composed. An element is never described as
protocol nodes, and a block never encodes app chrome.

The test for which a thing is: **is its structure described by the protocol?** Yes — it is a block.
No — it is an element. Elements live under `elements/`, a tier beside `blocks/` and `primitives/`.

## Consequences

- "Should this be a block?" has an answer: if the protocol cannot describe its structure as data, it
  is an element, not a block.
- The manifest stays a data payload ([[0036]], [[0037]]), never a UI description — the navigation
  renders it but is not derived from it as nodes.
- `elements/` is where the context switcher and future chrome land, next to the server-driven tiers
  rather than mixed into them.
- An element is authored the way the shell is ([[0040]], [[0041]]) — coss components composed by
  hand — not resolved through a registry, so it carries no fallback and no kind dispatch.
