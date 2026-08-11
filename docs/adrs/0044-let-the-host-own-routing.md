# 0044. Let the host own routing

- Status: Accepted; TanStack dependency withdrawn by [[0065]] and shell rule changed by [[0066]] (2026-07-28)
- Date: 2026-07-23

## Context

The host must support custom pages, file-based routes, and its own build tools. Backlit provides methods, not a framework or server ([[0039]]).

## Decision

The host creates, configures, and mounts its router. Backlit does not provide router build tools. Backlit provides default page components that the host can use in route files.

A specific static host route can replace a default dynamic route. A host can also use `useView` and `BacklitNode` to create a custom page from a view response.

`BacklitApp` manages TanStack Query, transport, and registries. It does not create a router.

The original decision let Backlit blocks use TanStack Router search state directly. The host forwarded the full query string to the backend without client validation.

## Consequences

- The host controls route files, navigation history, and build configuration.
- The host must add small route files for default Backlit pages.
- Custom pages use normal host routes.
- The original design required TanStack Router.

## Amendment (2026-07-28)

[[0065]] removes the TanStack Router dependency from rendered blocks. The renderer receives a `Link` component and does not read the URL.

[[0066]] changes shell ownership. Backlit provides the shell from the manifest, and the host mounts it as a route component.

The host still owns and mounts the router. Backlit still provides no router build tools.
