# 0036. Use the manifest as app-shell startup data

- Status: Accepted
- Date: 2026-07-22

## Context

The renderer needs app-shell data before it requests a view. A list of all resources and views would require all resource modules to load at startup ([[0035]]).

## Decision

The manifest contains only app-shell data:

- app preferences, such as colors and a logo;
- the current user;
- navigation ([[0037]]).

The manifest is not a list of resources or views. The app can produce it without loading a resource module.

## Consequences

- Manifest production does not load resources.
- New manifest properties require a specific app-shell need.
- The host resolves the current user for each request.
- The app does not advertise all resource content at startup.
