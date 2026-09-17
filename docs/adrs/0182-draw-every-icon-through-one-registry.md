# 0182. Draw every icon through one registry

- Status: Accepted; widens [[0052]] to every icon on the page
- Date: 2026-09-17

## Context

[[0052]] made a navigation icon a name the client resolves from a registry, so
a producer never ships a component. It covered the icons a node names, and
nothing else.

The icons a component draws for itself were not covered. A caret in a select, a
check in a checkbox, a close in a dialog: each component imported one from an
icon library. So a page drew from two sources at once, and an application that
wanted another family could change only half of them. The renderer and the
design system had also drifted to two different families, which put two
drawings of the same arrow in one table header.

## Decision

Every icon either package draws is named, and the name is answered by one
registry.

The registry belongs to the design system, because both packages read from it
and the design system does not depend on the renderer ([[0048]]). It supplies
`IconsProvider`, `useIcon`, `useIcons`, an `Icon` component, and the default
set. The context holds the default set, so a component outside a provider
still draws.

A name says the role, not the picture: `close`, not `x`; `sort-ascending`, not
`arrow-up`. A name that says the job can be answered by any family, which is
what lets an application replace the whole set.

The default set holds the icons the two packages draw for themselves and
nothing more. An icon an application names — one for each entry of its
navigation — is registered by that application. Phosphor supplies the default
set.

`BacklitProvider` layers the registries in the order it already uses — the
default set, then each extension, then the application — and gives the result
to `IconsProvider`. One registry then answers for a name a node carries and for
a name a component of the design system draws with.

## Consequences

- An application replaces the icon family for the whole page, including the
  parts it does not write, by registering the role names with another family.
- An application that names an icon in its navigation registers it. The names
  the default set held for that purpose — `users`, `orders`, `settings` and the
  rest — are gone.
- A prop that belongs to one family stays out of the registry's component type.
  A filled star is a name of its own, `star-filled`, because a weight is
  Phosphor's idea alone.
- One family is bundled, not every icon of it. The default set names about 25
  icons, and an application pays for the ones it adds.
- `lucide-react` leaves the renderer. The design system is the only package
  that names an icon library.
