# 0047. Put the design system in its own package

- Status: Accepted
- Date: 2026-07-23

## Context

coss components are generic UI parts. Backlit blocks, primitives, and runtime components are specific to Backlit. One package mixed these two concerns.

## Decision

Put coss components, `cn`, the media-query hook, and theme tokens in `@backlit/design-system`.

`@backlit/ui` depends on this package. The design system does not depend on Backlit.

Use the design system as a shared peer dependency. The host and `@backlit/ui` must resolve one installed instance ([[0042]]).

The design system provides source components and theme tokens, not compiled CSS. The `@backlit/ui` build scans both packages and produces one `style.css` file.

## Consequences

- The design system can be used without Backlit.
- One installed instance provides one context and theme.
- The host imports one compiled stylesheet.
- The dependency must remain one-way ([[0048]]).
