# 0052. Navigation icons are tokens resolved by a client registry

- Status: Accepted
- Date: 2026-07-23

## Context

The shell's navigation is a list of authored entries — a label, a resource, a view ([[0037]]). A
polished sidebar leads each entry with an icon; without one the menu reads as a bare list. The icon
belongs to the entry: it is the same authored identity as the label, not something the renderer can
infer from the resource.

An icon cannot travel as a component. The manifest is a wire payload ([[0036]]); a React element
does not serialise, and the producer must not depend on the renderer's icon library. What can
travel is a name — a token the producer picks and the client resolves.

The renderer already resolves the unresolvable-on-the-wire through registries: a field kind resolves
to a primitive, a node kind to a block, each with a fallback ([[0020]], [[0031]]). An icon token is
the same shape of problem — a stable name on the wire, a component on the client — so it takes the
same shape of answer.

## Decision

A navigation entry carries an optional `icon`: a string token, not a component. `NavigationItem`
gains `icon?: string`. The client holds an icon registry — token to component — and `BacklitNavigation`
renders the resolved icon beside the label; an entry with no token, or a token with no entry, renders
without an icon rather than failing. The default registry is backed by the renderer's icon set, and a
host overrides or extends it the way it overrides primitives and blocks ([[0020]]), so an app can map
its own tokens or reskin the icons without touching the manifest.

The token is semantic, not a file path or a library-specific identifier: it names what the entry is
("users", "bookings"), and the registry decides how that looks. This keeps the manifest independent
of any one icon library, consistent with the protocol carrying meaning and the renderer carrying
appearance ([[0002]]).

## Consequences

- The manifest gains one optional field; entries without an icon render as before, so this is
  additive.
- Icons are themeable at the host without a protocol change: the registry is the seam, mirroring the
  primitive and block registries ([[0020]], [[0031]]).
- The producer must pick tokens the client knows; an unknown token degrades to no icon, the nav-tier
  echo of the primitive/block fallback ([[0031]]).
- A future manifest concern that is also presentational-by-token — a resource's colour, say — has a
  precedent to follow rather than inventing a second mechanism.
- Icons are limited to what a token can express; a per-entry arbitrary glyph is out of scope, which
  is the point — the manifest names, the registry renders.
