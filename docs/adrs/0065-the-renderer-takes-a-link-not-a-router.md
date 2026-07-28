# 0065. The renderer takes a Link, not a router

- Status: Accepted; retracts [[0044]]'s TanStack-coupling clause
- Date: 2026-07-28

## Context

[[0044]] gave the router to the host and accepted a price for it:

> Backlit's data blocks consume TanStack Router directly, so the host's router must be a
> TanStack router, and the view routes must leave search unvalidated. This coupling is the
> price of not reimplementing URL state.

The price turned out to be larger than the thing bought. `@tanstack/react-router` is a runtime
dependency of `@backlit/ui`, so a host that runs any other router cannot mount Backlit at all —
the host owns the router in name, but only one router is admissible. That is not what [[0044]]
set out to say.

It is also more coupling than the code needs. Four call sites reach for the router:
`useParams` in `useArea`, `useLocation` in the collection page and in the navigation, and `Link`
in the navigation. Three of the four want the same thing — the current address — and in every
one of them the host already has it, because the host owns the route that matched. Only the
link is genuinely beyond reach: rendering an in-app navigation without a full page load is
something only the host's router can do.

## Decision

**The one router capability Backlit takes is a `Link` component.** It is supplied through the
context alongside the primitive, block and icon registries, and it is the only thing a host must
provide to mount the renderer under a router of its choosing.

**The `Link` receives an address, never a URL.** Its props are the identity a navigation entry
already carries — a resource and a view — and the host turns that into whatever its own scheme
says. Backlit does not build paths, parse them, or hold a template for them. This is what
[[0023]] meant by the web host owning the URL scheme, which the renderer had been quietly
violating by hard-coding `/${resource}/${view}` in the navigation and splitting it back apart in
the collection page.

**The current address arrives as a prop, not from a hook.** `BacklitCollectionPage` takes the
resource and view it should render, `useArea` takes the resource it should locate, and
`BacklitNavigation` takes the address it should mark active. Each caller is a host component
sitting inside the host's router, so each already holds the answer.

## Consequences

- `@tanstack/react-router` leaves `@backlit/ui`'s dependencies. Any router works, and "the host
  owns the router" becomes true rather than aspirational.
- The renderer never reads a URL. The `/${resource}/${view}` shape lives in the host's `Link`
  and nowhere else, so a host is free to mount Backlit under a prefix, a locale segment, or a
  scheme of its own without Backlit knowing.
- `useArea` stops being router-coupled for a reason unrelated to routing. It was a manifest
  lookup that reached for `useParams` to find its own input; taking the resource as an argument
  makes it a pure lookup.
- Three public signatures change. The only host affected is the playground, which holds the
  address in the route that matched and passes it down.
- No hook crosses the boundary. An earlier sketch put `useAddress()` in the context next to
  `Link`; passing the address as a prop removes the need for a hook contract, and with it the
  question of whether a hook called through a registry object is still a hook.
- A host that wants no router at all — a single-screen embed — supplies a `Link` that renders a
  plain anchor, or one that does nothing. Neither is a special case.

## What this does not say

The address is not gone from the protocol's concerns. A resource and a view are still the
identity everything is keyed by ([[0004]], [[0023]]); what changes is that the renderer no longer
turns that identity into a string. [[0044]]'s other half stands: the host still constructs and
mounts its own router, and Backlit still ships pages rather than routing.

Nor does this settle where the address comes from in a host that would rather not thread it.
[[0067]] adds an optional layer that reads it from the router directly; this record is the core
that layer sits on.
