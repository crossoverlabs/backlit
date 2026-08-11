# 0022. Declare filters on zones and place controls separately

- Status: Accepted
- Date: 2026-07-21

## Context

Zones own state and refresh scope ([[0021]]). Therefore, a table or field must not own a filter. Filter declaration and control placement are separate concerns.

## Decision

Declare a filter on its zone. Declare a page-level filter on the view, which is the root zone. A leaf node can show a filter control but cannot own the filter.

Each zone declares all its filters in one place. A field or column does not add a filter to its parent zone. The declaration defines the filter name, kind, options, and label.

Place a control by reference to the filter name. Placement does not declare the filter again. The zone continues to own its state and refresh scope.

## Consequences

- A control uses the same renderer at each valid placement.
- A placement needs only the filter name.
- A declared filter without a placement is not visible.
- Deep filter declaration is rejected. It can be added later only as a convenience.
