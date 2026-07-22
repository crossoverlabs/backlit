# 0026. Primitives, blocks and hosts, and no zone within a zone

- Status: Accepted
- Date: 2026-07-22

## Context

The vocabulary had three kinds of thing but only two names. [[0020]] already resolves
"primitives and blocks" from a registry, and [[0021]] describes a scope-and-refresh
container — the view and the zone — without naming its kind. Left unnamed, the third kind
blurs into the second, and a question like "can a zone nest?" has no settled home.

## Decision

The vocabulary has three tiers. Primitives are the leaf values — fields today ([[0018]]).
Blocks arrange primitives and data into a renderable unit: tables, widgets, widget groups,
charts, sections, form steps and the like. Hosts own scope — filter state, the refresh
boundary and the URL namespace ([[0021]], [[0023]]). Hosts are exactly two, the view and the
zone; nothing else owns scope. A widget or a table is a block, never a host: when it shows a
filter bar it renders its enclosing host's filters, it does not own them.

The one structural invariant is that no zone descends from another zone. The view is the
only host that may contain hosts; a zone contains blocks and primitives but never a host. A
zone may sit inside a layout block, such as a widget group, provided that block is under the
view and not under a zone — so the rule is stated over ancestry, not over direct children. A
block may still constrain its own children — a form step holds groups, a section holds rows;
"a host accepts blocks" is the top-level rule, not a claim that every block accepts every
block.

## Consequences

- Independent refresh is a host capability, so a widget that must refresh on its own is
  wrapped in its own zone; a widget is never a refresh boundary by itself ([[0021]]).
- A widget group under the view may arrange zones; the same group under a zone may not,
  because a zone descended from a zone is forbidden. Enforcement tracks whether composition
  is already inside a zone.
- Violating the invariant is an authoring error and throws ([[0029]]); it is never a
  rendering-time defect.
- The word host is reserved for the scope-owning tier; a block that renders a bar is a
  placement site, not a host ([[0028]]).
