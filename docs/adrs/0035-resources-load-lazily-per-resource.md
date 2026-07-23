# 0035. Resources load lazily, one resource at a time

- Status: Accepted
- Date: 2026-07-22

## Context

An app may expose many resources, each pulling in its own queries, schemas and dependencies.
Importing all of them to answer any request makes boot cost scale with the size of the app —
most of it spent on resources a given request never touches. A view is evaluated only when
requested ([[0033]]), so the code behind it need not be present until then.

## Decision

The app holds resources behind lazy loaders, not as imported instances ([[0034]]). A resource's
module is imported only when a request targets one of its views; until then it is never
evaluated. Granularity is the whole resource: importing it brings all of its views and actions
at once. Anyone who needs to defer more than that does so inside their own callback. Boot loads
the app shell and nothing else.

## Consequences

- Boot cost is flat in the number of resources; a request pays only for the resource it hits.
- The app can describe itself — its shell and its navigation — without importing a single
  resource ([[0036]], [[0037]]), which is what keeps boot cold.
- A resource that statically references another pulls it in with it; a cross-linked set loads as
  a cluster, which is accepted.
- Per-view laziness is deliberately not offered: the resource is the unit, and its import is paid
  once, after which everything it holds is free.
