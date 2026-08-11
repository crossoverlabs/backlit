# 0028. Place one filter bar for each zone

- Status: Accepted
- Date: 2026-07-22

## Context

[[0022]] separates filter ownership from control placement. The protocol needs a limited set of valid filter-bar placements.

## Decision

The zone owns filter declarations, state, refresh scope, and the URL namespace. One bar slot controls where the filter bar appears.

The author can place the bar on the zone or on one block in that zone. A block can show the bar in its own visual container. In both cases, the bar changes the enclosing zone state.

The zone slot is the default. Arbitrary placements, such as per-column popovers, require a custom block.

## Consequences

- Each zone can have at most one filter bar.
- Two filter bars in one zone are an authoring error ([[0029]]).
- Bar placement does not change refresh scope.
- A zone without its own title can be a plain refresh boundary.
