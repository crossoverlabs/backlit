# 0008. Separate protocol properties from row data

- Status: Accepted; ADR 0095 removes the `meta` object
- Date: 2026-07-17

## Context

The first table node used `meta` for configuration and `data` for rows. Without a rule,
the two properties could contain the same categories of values.

## Decision

Author-defined row keys must be inside `data`. Protocol configuration must not share the
same object with row keys.

The first implementation put configuration in `meta`. ADR 0095 later moved this
configuration to flat node properties. The separation rule remains active.

## Consequences

- Protocol properties cannot conflict with author-defined field names.
- Remapping can remove undeclared row keys and invalid values.
- The old planned `rowActions`, `bulkActions`, and `onClick` names were never implemented
  and must not be reused.
