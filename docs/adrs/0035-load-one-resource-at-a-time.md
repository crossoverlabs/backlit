# 0035. Load one resource at a time

- Status: Accepted
- Date: 2026-07-22

## Context

An app can have many resources with separate queries and dependencies. Loading all resources at startup makes startup time increase with app size.

## Decision

The app stores lazy resource loaders, not imported resource instances ([[0034]]). It imports a resource module only when a request uses one of its views. The complete resource loads at that time, including all its views and actions.

Authors can use more lazy loading inside their callbacks. Startup loads only the app shell.

## Consequences

- Startup does not load resource modules.
- A request loads only its target resource and its static dependencies.
- Static cross-resource imports can load a group of resources.
- Backlit does not provide per-view lazy loading.
