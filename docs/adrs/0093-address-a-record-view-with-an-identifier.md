# 0093. Address a record view with an identifier

- Status: Accepted; record-view terms superseded by [[0094]]; relation design superseded by [[0097]]
- Date: 2026-08-03

## Context

Collection views had no way to address one record. Redirects and relation links already needed this capability. Edit actions also needed record identity outside submitted form values.

## Decision

The original design added `resource.rowView()` and `resource.rowAction()`. Their contexts required `rowId`. Record identity went in the address, while submitted data stayed in the request body.

Definitions exposed `needsRow`. The host rejected a missing identifier for a record definition and an extra identifier for a collection definition before running the resolver.

A relation referenced a record view through `linkTo`. `ref` rendered as a link, while `has` rendered as text. `BacklitRowPage` handled record routes.

## Consequences

- Relations could link to one record.
- Relation keys remained runtime-checked.
- Direct relation references could load another resource module.
- Record pages and page headers needed the identifier.
- Tables still had no row-link rule.

## Superseded

[[0094]] replaces record-specific definitions with declared parameters on all views and
actions. [[0097]] replaces inline relation link targets with role variants and declared
argument keys.
