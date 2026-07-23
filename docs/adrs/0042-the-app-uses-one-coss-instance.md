# 0042. The app builds on a single coss instance

- Status: Accepted; mechanism amended by [[0047]] (2026-07-23)
- Date: 2026-07-23

## Context

The UI is composed entirely of coss components ([[0040]]), copied into the renderer package. The
consumer composes the shell ([[0041]]) from coss components too — a sidebar, an inset, a footer.
coss's sidebar carries React context: a provider holds collapse and mobile state that its menu
buttons read, and Backlit's navigation renders those menu buttons.

## Decision

Backlit's components and the consumer's shell use one coss instance. coss is copy-paste, so a
component is a specific module with a specific context object; two copies are two contexts that
cannot see each other. The renderer package therefore re-exports its vendored coss from a
`components` subpath, and the consumer composes the shell from that — not a separately installed
coss. Backlit's own runtime, the app pieces of [[0041]], is a distinct subpath, kept apart from
the coss re-exports. One instance means one context and one theme across the whole app.

## Consequences

- The consumer does not bring their own coss for the shell; they theme through the shared coss's
  tokens, not a parallel copy.
- Backlit's navigation and the consumer's sidebar provider are one sidebar, because they resolve
  to the same context object — the reason the re-export exists at all.
- Splitting the subpaths — coss under one, Backlit's own API under another — draws a clear line
  between what is vendored and what is Backlit's.
- A build that emitted coss twice, once per entry, would reintroduce the split silently; the
  components must resolve to a single shared chunk.

## Amendment (2026-07-23)

The single-instance requirement stands; its mechanism has changed. coss is now its own package,
`@backlit/design-system`, rather than a `components` re-export subpath of `@backlit/ui` ([[0047]]).
One instance is now enforced by making the design system a shared peer dependency — the host and
`@backlit/ui` resolve to one install — instead of by re-exporting a vendored copy. The concern is
unchanged: two copies are two contexts; the guarantee is now a resolution rule across packages, not
a subpath boundary within one.
