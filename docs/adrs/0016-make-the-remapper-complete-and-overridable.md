# 0016. Make each role remapper map complete and extensible

- Status: Accepted; amended by [[0119]]
- Date: 2026-07-17

## Context

Every field role needs a remapper for each field kind that it supports. Hosts also
need global changes for data-source formats such as epoch seconds or `'Y'` booleans.

## Decision

Use a plain object with one remapper for each field kind that a role supports. Type it
with `FieldRemapperMap<Role>`.

`remappers.registerRole` requires the complete map. `remappers.registerRemappers`
accepts a partial map and merges it into a registered role. These registrations are
global. Blocks do not accept local remapper overrides.

A remapper receives the value selected at the field name, its field, the complete
record, its parent `FieldRemappers`, and the defect reporter. It decides how its
field kind handles a missing key, `null`, and `undefined`.

## Consequences

- A new supported kind causes a compile error until the role has a remapper.
- Overrides must handle empty values.
- Missing keys and present empty values remain different cases.
- A missing selected-role remapper reports a defect and uses the display or input
  fallback. A missing fallback remapper causes a runtime error.
- One role and field kind have one remapping rule in the process.
