# 0034. Let the app assemble resources

- Status: Accepted
- Date: 2026-07-22

## Context

Resources, views, and actions need an authoring container. The protocol does not define an application or routing ([[0004]]).

## Decision

The app is an authoring-only container. It registers resources and connects delivery adapters. A resource contains its views and actions. The app registers resources, not separate views.

The app and its resources do not enter protocol responses ([[0012]]).

## Consequences

- The app defines the complete set of resources.
- Moving a resource also moves its views and actions.
- Routing, delivery, and the app shell remain outside the protocol.
- A renderer receives only protocol nodes.
