# 0041. BacklitApp owns the router and Query client; the consumer composes the shell

- Status: Accepted; router clause amended by [[0044]] (2026-07-23)
- Date: 2026-07-23

## Context

The web client owns navigation and caching on TanStack ([[0024]]), and delivery is methods a
host mounts rather than a server Backlit ships ([[0039]]). That left open who sets up the router
and the Query client on the frontend, and how a consumer arranges the app around them. A
consumer never meaningfully tunes the router or the cache; they do care about the shell — the
sidebar, where content sits, what they slot into it.

## Decision

`BacklitApp` owns the plumbing — the TanStack Router and the Query client — and hides it. What
it exposes is composition: the shell is authored as ordinary JSX children, with two Backlit
anchors dropped into it — the outlet, where the addressed view renders, and the navigation,
driven by the manifest. Everything else is the consumer's own JSX, arranged freely; a thing
injected between the navigation and the footer is a matter of JSX order, not a slot API. Because
the router is Backlit's, the navigation resolves its own links and the consumer never wires
routing. The single catch-all route ([[0024]]) renders the composed shell.

## Consequences

- This is the frontend counterpart to [[0039]]: Backlit is composed into an app, not adopted as
  one. The consumer owns the layout; Backlit owns the runtime.
- Layout lives in the consumer's JSX and CSS, never a Backlit slot vocabulary — [[0025]] taken to
  the shell.
- Hiding the router forecloses a non-Backlit page: a screen outside the view protocol needs a
  future escape hatch. This is an accepted bet that such pages are rare, not an oversight.
- The router and Query client are not on the public surface; a consumer cannot reach past
  `BacklitApp` to them, which keeps the boundary a boundary.

## Amendment (2026-07-23)

The router-ownership half of this decision is retracted; see [[0044]]. The host now owns the
router — the TanStack setup, the file-based routes, and the shell as its own root route — and
Backlit ships the default view page as a component dropped into a route file. What stands from
this record is the rest: `BacklitApp` still owns and hides the Query client, the transport and the
registries, and the consumer still composes rather than configures. The escape hatch this record
deferred — a page outside the view protocol — is no longer needed: such a page is just another
route file the host authors.
