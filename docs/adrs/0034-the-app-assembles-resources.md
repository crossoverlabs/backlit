# 0034. The app is the authoring host that assembles resources

- Status: Accepted
- Date: 2026-07-22

## Context

Resources, views and actions are authored in isolation; the resource is authoring-only and never
crosses the wire ([[0012]]). Nothing gathered them into a whole that a delivery layer could
serve. The protocol has no notion of an application — it expresses views and nodes, and it owns
no routing ([[0004]]) — yet something must know the set of resources an app exposes and be the
place a request is resolved against.

## Decision

The app is an authoring-only container, the resource's counterpart one level up. It is where
resources are registered and where delivery attaches, and like the resource it never crosses the
wire ([[0012]]). Views and actions are not gathered by a separate assembly step: each attaches to
the resource it is authored on, and the resource is the unit the app registers. The app registers
resources, not loose views. As with routing ([[0004]]), the protocol has no app; the app is the
authoring and delivery seam around it.

## Consequences

- One place knows the full set of resources an app serves, and it is authoring, not protocol.
- A resource carries its own views and actions, so moving a resource moves them with it and
  nothing is re-listed at the app.
- The app is the natural home for what the protocol refuses — routing, delivery, the shell — kept
  off the wire.
- What reaches a renderer is still only nodes ([[0012]]); the app, like the resource, stays behind
  the seam.
