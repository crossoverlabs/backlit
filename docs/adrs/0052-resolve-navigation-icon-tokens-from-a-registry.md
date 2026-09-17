# 0052. Resolve navigation icon tokens from a registry

- Status: Accepted; widened by [[0182]] (2026-09-17)
- Date: 2026-07-23

## Context

Navigation entries need icons. A React component cannot be protocol data, and the producer must not depend on the client icon library.

## Decision

Add an optional `icon` string token to each navigation entry. The client resolves this token from an icon registry and shows the component beside the label.

An absent or unknown token shows no icon. The host can add or replace registry entries.

Tokens must be semantic names, such as `users` or `bookings`. They must not be file paths or library-specific identifiers.

## Consequences

- The change is optional and additive.
- Hosts can replace icons without a protocol change.
- Producers must use tokens that the client knows.
- A token can express a semantic icon name, not an arbitrary glyph.

## Amendment (2026-09-17)

[[0182]] gives the same registry to every icon the packages draw, not only to
the ones a node names, and moves it to the design system. The registry holds
the icons those packages draw for themselves; a name a navigation entry carries
is registered by the application.
