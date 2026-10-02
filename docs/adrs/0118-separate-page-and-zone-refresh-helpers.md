# 0118. Separate page and zone refresh helpers

- Status: Accepted; amends refresh authoring in [[0092]]; zone refresh helper
  changed by [[0208]] (2026-10-01)
- Date: 2026-08-13

## Context

`RequestContext.refresh` accepted zero or more zone names as separate arguments.
The same method requested two different operations: a complete page refresh when
it received no names, or a partial refresh when it received names.

## Decision

Use `RequestContext.refresh()` only for a complete page refresh.

Use `RequestContext.refreshZones(zones)` for a partial refresh. Pass the zone
names as one array.

```ts
ctx.refresh();
ctx.refreshZones(["basket", "totals"]);
```

Keep the refresh protocol data unchanged.

## Consequences

- Each method requests one refresh scope.
- A caller can prepare the zone list before it requests the refresh.
- Separate zone arguments do not compile.
- Refresh response data and host behavior do not change.
