# 0047. The design system is its own package

- Status: Accepted
- Date: 2026-07-23

## Context

The UI is composed entirely of coss components ([[0040]]), which live inside `@backlit/ui` — the
vendored components under a `components` subpath, plus the `cn` helper, the media-query hook and
the theme. [[0042]] already drew a line between what is vendored coss and what is Backlit's own,
by splitting them across subpaths. That line is now a package boundary waiting to happen: the coss
layer is generic and domain-agnostic, while the rest of `@backlit/ui` — primitives, blocks, the app
runtime — is the Backlit-specific renderer. Holding both in one package conflates a reusable design
system with the thing built on top of it.

The prerequisite for extracting it holds. Every coss component imports only `cn`, the media-query
hook, and external libraries; nothing in the coss layer reaches into a Backlit concern. The
dependency is already one-directional.

## Decision

The coss layer becomes its own package, `@backlit/design-system`: the components, the `cn` helper,
the media-query hook, and the theme tokens. `@backlit/ui` depends on it, and the dependency runs one
way — the renderer composes the design system, never the reverse.

The design system is a shared peer dependency, which is how [[0042]]'s single-instance rule is now
enforced: the host and `@backlit/ui` resolve to one install, so the sidebar context and Base UI are
a single instance rather than two copies that cannot see each other. The `components` re-export of
[[0042]] is retired; the shell composes from the design-system package directly.

Backlit keeps owning the single compiled stylesheet. The design system ships its components and
theme as source, not compiled CSS; `@backlit/ui`'s build scans both the design system and its own
primitives, blocks and pages, and emits the one `style.css` a host imports. The host still imports
one file and configures no build.

## Consequences

- `@backlit/ui` narrows to what it is — the renderer and the app — and the design system is reusable
  on its own terms, by Backlit or anything else.
- The single-instance rule of [[0042]] becomes a peer dependency rather than a re-export: one install,
  one context, one theme, enforced by resolution instead of a subpath convention.
- One compiled stylesheet still ships, because `@backlit/ui` remains the compiler and scans both
  packages; a host that hardcodes a utility class in either still finds it in the output.
- The one-way dependency is not merely today's state; that it holds as the system grows is its own
  decision ([[0048]]).
