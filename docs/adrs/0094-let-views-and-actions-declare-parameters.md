# 0094. Let views and actions declare parameters

- Status: Accepted; supersedes record-specific terms in [[0093]]; argument term updated by [[0098]]
- Date: 2026-08-04

## Context

One record identifier cannot support slugs, parent identifiers, and other address requirements. Backlit must support these values without defining host URL templates.

## Decision

A view declares an ordered parameter list:

```ts
view("detail", { params: ["id", "slug"] }, resolver);
```

The resolver receives a typed map from these names to invocation values. A view without parameters is complete without extra identity values. Actions use the same declaration.

Retire `rowView`, `rowAction`, their definition and context types, and `needsRow`. A record view is a view with `params: ['id']`.

An address identifies resource, view or action, and ordered values. [[0098]] names those values `args`. The protocol does not define how the host puts an address in a URL.

Serialize an address key as a fixed resource and definition prefix followed by encoded argument segments in declared order. Do not support interleaved static path templates.

Before a resolver runs, compare argument count with declared parameter count. A
mismatch returns an error response with status `404`. Each value remains an opaque
string.

Identity uses address arguments. Submitted data uses the request body. Filter, sort, and calendar state use the host query string.

A relation link maps each target parameter to a source record key. The parameter tuple makes missing mappings a compile-time error. Navigation entries can target only views without parameters.

A definition can create a checked address and derived key from named values. Do not store the derived key in protocol data.

Do not prefix protocol keys with `$`, `@`, or `__`. Authored keys remain nested under value objects such as `data` and parameter maps.

## Consequences

- One view and action model replaces record-specific models.
- Protocol nodes use view and zone names. Record identity uses address arguments.
- Relation authoring maps all declared parameters.
- Hosts use catch-all routes and validate argument count.
- Parameter schemas, path templates, table row links, and registered-target checks remain open.
