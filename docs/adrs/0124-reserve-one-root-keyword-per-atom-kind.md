# 0124. Reserve one root keyword per atom kind

- Status: Accepted; changes the URL shape of [[0110]] and [[0111]]; atoms
  from [[0123]]; the registry shape amended (2026-08-18); the zone name at level
  two changed to the zone ID by [[0208]] (2026-10-01)
- Date: 2026-08-15

## Context

Before this decision, filter names, zone names, and reserved words such as
`page` shared the root of the query string. Each new kind of state reserves
one more word, and an extension can reserve a word that an application
already uses as a filter name. The set of reserved words grows without a
limit, and each addition can break an existing URL.

## Decision

Each atom kind reserves one root keyword: `f` for filters, `p` for the
paginator, `s` for the sorter. An extension's kind reserves its own keyword.
A registry holds the keywords and refuses a duplicate at boot.

A keyword is always a group and never a bare scalar. The grammar has three
levels:

```
?f[name]=virk&p[page]=2&f[orders][date-range]=aa..bb&p[orders][page]=3
```

1. Level one is a registered keyword. The root set is closed.
2. Level two is a field name (view scope) or a zone name (zone scope).
3. Level three is a field name (zone scope).

The rules:

- Field names come from the atom's declaration, never from a variable name
  or an object key. URL names are a public contract; code identifiers are
  not.
- A zone name that equals a view-scope field name of the same kind is
  refused at registration, on every request.
- A kind's keyword is frozen. An instance renames its fields through its
  options, never its keyword. Two atoms of one kind in one scope collide on
  their field names, and the second definition renames:
  `p[page]=2&p[customers_page]=3`.
- The spelling layer ([[0111]]) accepts three levels under a registered
  keyword. Its other rules do not change. The scalar-and-group rule of
  [[0110]] stays, and the always-a-group rule keeps it out of reach.
- Unknown root keys pass through unchanged, as before.

## Consequences

- Filter names cannot collide with anything. They never touch the root.
- A new kind, from core or from an extension, costs one keyword and one
  boot-time check. Existing application URLs do not break.
- The URL gives up the bare form: `?page=2` becomes `?p[page]=2`.
- The paginator has room for more fields, for example `p[perPage]=100`,
  without a new root keyword.
- [[0110]] and [[0111]] need amendment notes: the root no longer holds
  filter names or zone names, and depth grows to three under keywords.

## Amendment (2026-08-18)

There is no separate registry and no boot-time step. The keyword and the
result flags ([[0126]]) live on the atom itself, and the checks run where
atoms meet: when a scope registers its atoms, on every request.

- Two atoms under one keyword must agree on their flags. A disagreement is
  refused — an extension kind that claims `f` with different flags cannot
  register.
- The field-name collision this decision describes is enforced: two atoms
  of one kind in one scope with one field name are refused, in the view
  scope and inside each zone, and the second definition renames.
- An extension kind is an atom class with its own keyword. It registers
  nowhere else.
