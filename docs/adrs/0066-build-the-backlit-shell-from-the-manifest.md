# 0066. Build the Backlit shell from the manifest

- Status: Accepted; page header added on 2026-07-29; amends [[0041]] and [[0044]]
- Date: 2026-07-28

## Context

Each host wrote the same sidebar frame and repeated Backlit manifest rules. The manifest already contained the app title, logo, and navigation.

## Decision

Backlit provides the standard shell. It includes the frame, sidebar, navigation, and brand row. The host mounts it and supplies `Link` and the current address.

All shell content comes from the manifest. `preferences.title` and `preferences.logo` define the brand. Area navigation defines the menu.

`useArea` returns the first authored area when the address does not identify a resource. Backlit owns this manifest rule.

The shell does not accept custom region properties.

## Consequences

- The app definition controls the shell brand.
- Hosts do not repeat manifest interpretation.
- The host still owns and mounts the router.
- Footer links and the area selector remain deferred.
- `BacklitNavigation` remains available for a custom frame.
- Backlit still does not provide a server, build tools, or route discovery.

## Amendment (2026-07-29)

The shell frame now shows the page header. `BacklitPageHeader` shows the view title, description, and matching navigation icon. It remains fixed while page content scrolls.

The component is an authored element, not a protocol block ([[0050]]). It receives the current address and uses the same cached view request as the page. A view without a title and description shows no page header. A custom non-Backlit page also shows no page header.

[[0051]] still defines header data on the view node. This amendment changes only the component that shows it.
