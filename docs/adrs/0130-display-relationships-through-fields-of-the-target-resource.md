# 0130. Display relationships through fields of the target resource

- Status: Accepted; link placement changed by [[0157]]
- Date: 2026-08-17

## Context

A ref or has field must say what of the related record it shows, and how
a link addresses a view from record data. The former mechanisms were a
`displayKey` — one key plucked off the related record — and link
variants with declared `argsKeys`. [[0127]] removes key maps, and a
plucked key cannot format: a money field on the relation arrived as a
raw number.

Two replacements were considered and rejected:

- **Declared identity.** A resource declares its identity field once,
  and a no-args `linkTo(view)` addresses the related record by it. It
  fails on its own assumption — a view declares its params, and nothing
  guarantees that the linked view wants the resource's identity.
- **Relation-owned link variants.** The ref carries its own `linkTo`
  variant and its own per-variant value types. Every variant a field can
  have would need restating on the relation, and the relation is not
  where a link belongs.

## Decision

A relation has no display variants and no display key. It declares the
field it displays through — a field of the target resource:

```ts
fields.ref("org", () => orgs, { display: "name" });

fields.ref("org", () => orgs, {
  display: orgs.get("name").configure({
    link: linkTo(
      () => orgDetail,
      (org) => [org.id],
    ),
  }),
});

fields.ref("org", () => orgs, {
  display: orgs.group([orgs.get("avatar"), orgs.get("name")]),
});
```

`display` takes a name that compiles against the target's declared
fields, or a field instance from it — `resource.group(fields)` mints an
anonymous group for several at once. The relation is required to declare
it; the wire node nests the display field's node under `display`.

The relation delegates and never converts: each related record is handed
to the display field's `VALUE_FOR` ([[0131]]), and that field produces
the value the way it does anywhere else — its own conversion, its own
variant and link. A relation reshapes and never reformats, so `ref` and
`has` have no remappers at all. One related record gives one value; a
`many` relation gives one per member; a member that is not a record is a
defect.

A link is an interaction on a field, not a display variant or a relation
concern ([[0157]]):

```ts
fields.text("airline").configure({
  link: linkTo(
    () => airlineDetail,
    (row) => [row.airlineId],
  ),
});
```

`linkTo(view, args, options?)` takes its args explicitly, as a
tuple for all records or a function of the record the field reads from
([[0127]]); the tuple is checked against the view's declared params, and
the args are required exactly when the view declares params — a view
with no params takes none, and a view with params linked without them
does not compile. A field link completes on the field itself: the node
carries the address, and the value carries the field's complete display
value with the link args beside it. No registry is involved ([[0155]]).
The renderer first renders the display variant and then wraps the result
in the link. Thus, a badge, currency, or other display can also be a link.

The function's record parameter is typed from the target resource's
declared fields where the variant names one through its thunk; on a
plain field, the block that holds the data anchors the type ([[0134]]).
This is a type, not a data promise: a value the function needs but the
record does not hold is a defect ([[0131]]).

Group members read off the record the group itself reads from — a group
is one property on the wire, not in the source ([[0068]]) — so a display
group over a related record reads that record directly.

## Consequences

- A formatted relation display comes free: a money field on the target
  formats as money, because the target's own field produces the value.
- The wrong-key failure class is gone. There is no key to mistype; a
  display name the target does not declare fails to compile.
- No key crosses the wire: `displayKey` and `argsKeys` do not exist, and
  the client reads resolved values only.
- Param-less views are linkable everywhere `linkTo` is accepted, which
  gives list views a path to create views.
- The relation node grew: `display` nests a complete field node. The
  renderer renders it by its own kind, one rule for every depth.
