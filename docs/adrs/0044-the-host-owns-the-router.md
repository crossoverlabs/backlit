# 0044. The host owns the router; Backlit ships pages, not routing

- Status: Accepted; TanStack-coupling clause retracted by [[0065]], shell clause amended by [[0066]] (2026-07-28)
- Date: 2026-07-23

## Context

[[0041]] had `BacklitApp` own the router and hide it, on the reasoning that a consumer never
tunes routing. Two needs pull against that. A host wants to author frontend pages by dropping
files in a folder — to build a bespoke screen outside the view protocol, or to consume a view's
SDUI response and rearrange it for one route. And [[0039]] settled that Backlit ships methods and
is mounted, not a framework a team adopts.

Filesystem routing is a build-time concern: the plugin that discovers route files runs in the
build that owns those files, which is the host's. For Backlit to own it, Backlit would have to
ship and configure build tooling — a Vite plugin registered in the host's config at least, and at
the limit a CLI that owns the build. That is the framework posture [[0039]] declined. The router
is also where filters and sorting live: a data block writes its state to the URL and the backend
reads it, so the router is not incidental plumbing but the app's own history and address bar.

## Decision

The host owns the router. Backlit does not construct, configure, or hide it. The host runs its
own TanStack Router — the file-based `routes/` folder, the router plugin, `createRouter` — and
authors the shell as the root route. Backlit ships the default pages as components: the view page
that fetches the addressed node and renders its blocks, dropped into a `$resource/$view` route
file (and a detail page into `$resource/$view/$id`). A more specific static route file —
`users/list` — overrides the default by TanStack's own static-over-dynamic ranking, not any
Backlit lookup.

`BacklitApp` shrinks to what is genuinely Backlit's: it owns the Query client, the transport
client and the primitive and block registries, and wraps the host's app as children. It knows
nothing of routing — the host renders its own `RouterProvider` inside, so mounting the router is
the host's too, not just building it. `BacklitApp` no longer creates a router or composes a shell.

A block reaches the URL because it renders inside the host's router, not because Backlit owns one:
consuming the router context is available to any descendant. Backlit forwards a view's entire
query string to the backend verbatim — it neither parses nor validates search params; the backend
is the authority on what they mean. A block reads and writes an individual param by the key its
node names, and reflects state by looking that key up; it never owns a sort-or-filter grammar. The
view route leaves search unvalidated so nothing is stripped in passing.

## Consequences

- Backlit ships no build tooling. Filesystem routing, static-over-dynamic precedence, back and
  forward, and shareable filtered URLs are all the host router's native behaviour, not Backlit
  machinery. This is [[0039]] carried to the frontend.
- A host pays more setup: it configures the router plugin and writes the root and catch-all route
  files. The catch-alls are thin — each drops in a Backlit component. A scaffold or doc can carry
  the boilerplate.
- Both authoring needs are one seam: a route file renders a bespoke component, or one that calls
  `useView` and re-places blocks through `BacklitNode`. Neither is a special case.
- Backlit's data blocks consume TanStack Router directly, so the host's router must be a TanStack
  router, and the view routes must leave search unvalidated. This coupling is the price of not
  reimplementing URL state.
- `BacklitApp` is no longer a one-call runtime that hides the router; it hides only the data and
  render plumbing. This amends [[0041]], whose router-ownership clause is retracted.
- The escape hatch [[0041]] deferred — a screen outside the view protocol — is dissolved: it is
  just another route file the host authors.

## Amendment (2026-07-28)

Two clauses are superseded. The coupling this record accepted — "Backlit's data blocks consume
TanStack Router directly, so the host's router must be a TanStack router" — is retracted by
[[0065]]. The renderer now takes a `Link` component through its context and reads no URL at all,
so any router works and the host's ownership of it is real rather than nominal.

The clause giving the host "the shell as its own root route" is amended by [[0066]]: Backlit
ships the shell, drawn from the manifest, and the host mounts it as a route component instead of
writing one.

What stands is the decision itself. The host still constructs, configures and mounts its own
router, Backlit still ships no build tooling, and a bespoke screen is still just another route
the host authors.
