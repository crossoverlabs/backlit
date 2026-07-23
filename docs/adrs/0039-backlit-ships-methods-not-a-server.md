# 0039. Backlit ships route-shaped methods, not an HTTP server

- Status: Accepted
- Date: 2026-07-22

## Context

Serving a view over HTTP needs routes, a request-to-view mapping and a response. Backlit could
ship a server that owns all of this. But `shaping.md` is explicit that Backlit runs on a team's
existing infrastructure and imposes no framework, and the web host — the URL scheme, the request
shapes — is already the host's to own ([[0023]]).

## Decision

Backlit does not ship an HTTP server. The app exposes its capabilities as methods, together with
a set of recommended routes, and a host mounts those onto whatever transport it already runs.
Backlit describes the routes it expects and provides the methods behind them; the wiring to a
concrete framework is the host's. The delivery layer is a thin adapter over the app's methods
([[0034]]), never a server Backlit owns.

## Consequences

- A team keeps its own server, middleware and auth; Backlit is mounted, not adopted wholesale, as
  `shaping.md` intends.
- The same app methods back a web adapter, a different framework, or a non-HTTP host with no
  change to the app.
- The recommended routes are a convention a host follows, not an interface the protocol enforces;
  the host still owns the URL scheme ([[0023]]).
- Because the adapter is thin, deferring it changes nothing structural: the methods are the
  surface, and a transport is added over them when it is needed.
