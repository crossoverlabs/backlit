# 0154. Serve options through lookups with params, on enum and ref

- Status: Accepted; completes the option case of [[0148]] and amends [[0099]]
- Date: 2026-09-02

## Context

[[0099]] made a lookup answer one search query. A ref field is its only
consumer, through `lookupVia`, and `identity` names the field a taken
record writes. [[0148]] decided that a lookup can also fill the options of
an option input, with the arguments read from the form. It did not decide
how the arguments reach the lookup, which kinds take the variant, what the
wire node contains, or when the client sends the request.

Four use cases decided this record:

- A category on a product. A relationship with no runtime dependency.
- A sub-category with a typeahead, filtered by the selected category. A
  relationship with a runtime dependency and a search.
- A sub-category with ten options and no typeahead. The same relationship,
  with a closed list.
- A state filtered by the selected country, where states are a static list
  in code and not a resource.

The fourth case is an enum. The author decides the kind by whether an
operator must edit the records, not by whether the list depends on another
field. Both kinds must load their options late, with or without a search.

## Decision

### A lookup declares params

`resource.lookup(name, { params }, resolver)` declares params, the same as a
view. The resolver reads `ctx.paramValues`. `searchQuery` stays on the
context and can be empty. A lookup without params is unchanged.

The request is `GET /:resource/lookups/:name/:args?searchQuery=`. The args
are strings in param order, the same as a view address.

A lookup declares its own fields with `setFields`. It does not need a
resource that owns the records. A lookup for a static list is registered on
the resource that uses it.

### Two input variants, on enum and ref

```ts
lookupVia(lookup, args?, { value, label, create? })
optionsVia(lookup, args?, { value, label })
```

- `lookupVia` is a search. The picker sends the typed text.
- `optionsVia` is a closed list. The client sends an empty search query and
  shows every record.
- `value` names the lookup field whose value the input writes. It replaces
  `identity`.
- `label` names the lookup field the closed input shows. It is required.
- `create` is only for a ref ([[0139]]).

`value` and `label` are checked against the lookup's declared fields. The
`value` field's declared value type is the input's value type, and the form
binding checks it against the action input ([[0083]]).

The picker rows still render every field the lookup declares.

### Args are sibling field builders or literals

`args` is a tuple with one entry for each declared param, in param order. A
wrong length is a compile error. A lookup without params takes no tuple.

An entry is a field builder or a literal value. A field builder means the
value of the field with that name on the same record as the input: the form
at the top, the group inside a group, the row inside a repeater row
([[0147]]). A literal is sent as it is.

The SDK emits the builder's name. The wire shape is the condition operand
([[0149]]): `{ path: string }` for a field, `{ value: unknown }` for a
literal.

The compiler cannot check that the builder is on the same resource. The
form throws at resolve when a path arg has no field with a control in the
same record scope. This is the rule a condition path has ([[0152]]).

### The wire nodes

The target is where to ask and what to send: the address and the args. It
does not know which control uses it or what the control reads from the
answer. The control is an input variant that holds the target and names the
two fields it reads:

```ts
type LookupTarget = {
  kind: "lookup";
  resource: string;
  name: string;
  args?: ConditionOperand[];
};

type SearchInputVariant = {
  kind: "search";
  lookup: LookupTarget;
  value: string;
  label: string;
  create?: VisitTarget;
};

type OptionsInputVariant = {
  kind: "options";
  lookup: LookupTarget;
  value: string;
  label: string;
};
```

`create` is on the search variant. It is picker behavior ([[0139]]).

The enum input variants gain both beside `select`, `radio`, and
`checkboxes`. The ref input variants replace the old target with both.
`lookupVia` makes the search variant and `optionsVia` makes the options
variant.

An enum with a lookup variant keeps its static options on the node. Display
reads the label from that list, the same as today. A lookup that serves a
list too large for the node is a later record.

### Client rules

- A request is sent only when every path arg has a value.
- `lookupVia`: the request is sent when the picker opens and on each change
  of the typed text, with the current args.
- `optionsVia`: the request is sent at mount and on each change of a path
  arg.
- When a path arg changes, the input is set to its empty value at once. The
  response does not restore it ([[0146]]).
- The mount run does not clear.
- A response for an older request is ignored.
- A concealed input is unmounted and sends no request ([[0152]]).
- The client reads the path args from current form data and settles them
  with the same delay as the search query, so a person typing into a text
  arg does not send one request per keystroke. This replaces the blur rule
  of [[0081]] for lookup args: react-hook-form gives no blur value event.

### Initial values

A ref initial value emits `{ value, label }` as before ([[0099]]). The
label half now reads the declared `label` field of the related record, not
the ref's `display` field.

An enum initial value is the stored value. The static options give its
label.

## Consequences

- [[0099]]: `identity` is `value`, `label` is required, and a lookup can
  declare params.
- [[0148]]: `needs` is the args tuple, and a field builder is the reference.
  The value case of [[0148]] is a separate record.
- One lookup serves a search picker and a closed list with one declaration.
- The ref input's fallback line, the first lookup field, goes away.
- A dependent input is declared once on the resource field. Every form that
  places the field gets the dependency.
- The renderer joins the existing condition watcher, the lookup query, and
  the form's set-value call. There is no new request shape.
