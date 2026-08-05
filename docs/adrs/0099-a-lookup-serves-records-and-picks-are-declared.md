# 0099. A lookup serves records, and every use of one is a declared pick

- Status: Accepted; settles [[0097]]'s deferred fourth request shape
- Date: 2026-08-05

## Context

[[0097]] reserved `lookupVia` and priced the lookup as a fourth request shape beside
the view, the partial and the action. The forms work now needs it: an order picks its
customer, a postcode fills city and state, and the first instinct — a general way to
expose JSON endpoints — was examined against every consumer we could name. Each one
sorted into a shape that already exists. Search and refresh-on-interval are zones or
view refreshes; live validation is the action asked early; an upload's URL minting is
machinery inside a field kind. What remained, twice, was one need: records offered as
answers for an input — fetched by a query, chosen by the user, landing in the form.
That need is the lookup, and nothing broader earned a surface.

The boundary with zones also needed a sentence. Zones already hold fields, and with
form state living in the DOM ([[0088]]) a zone-rendered input's value does submit — so
"zone content never reaches the payload" distinguishes nothing. What replacement can
never do is merge: a refresh that re-renders a surviving field cannot tell the
server's suggestion from the user's answer, and clobbers the answer.

## Decision

**A lookup is declared on the resource whose records it offers.** The same grammar as
views and actions — `customers.lookup('picker', resolver)` — creating is registering,
and the returned definition is what a consumer references, by identity, never by a
string address. The resolver is handed the builder the definition mints, one argument
past a view resolver's: it declares the fields the records are read through and sets
the records the query matched. Those declared fields are the whole of what the lookup
serves — the typed superset every consumer narrows from — and the records pass the
remapper against them at emit, like every data-carrying block ([[0015]], [[0084]]).

**A consumer's use is a declared narrowing, never a computed one.** `lookupVia(picker,
{ display: ['avatar', 'name'], pick: 'id', fill? })` rides the input's hint ([[0097]]:
uses ride the hints), and every word in it is a field name checked against what the
resolver declares. `display` names the fields a record shows, in order — rendered
through the same field kinds every block uses, so a flag or an avatar in a picker
costs nothing new. `pick` names the one field whose value taking a record writes into
the input — a scalar, always, because a store holds a scalar for a relation; an input
needing several values off the taken record is what `fill` is for, landing them on
sibling inputs, record key to input name, each set the way typing there would.
(An earlier draft of this record let a pick build an object from several names; it
was withdrawn before a consumer existed.)

**The wire carries the names one way and the node the other.** The hint serializes as
`{ kind: 'lookup', resource, name, display, pick, fill? }`; the request carries the
query and nothing else; the answer is the lookup's own node — `{ kind: 'lookup',
fields, data }` — the same shape for every consumer, with all narrowing applied by
the client that declared it. One URL per lookup however many forms use it, and
authorization gates once, at the declaring resource.

**The chain is typed end to end, and every declared value is held to the input.**
Each field kind declares the value it puts on the wire, where the kind is written —
text a string, number a number, enum the union of its option values — and a ref's is
whatever its lookup pick composes from the picked fields' declarations, wrapped by
cardinality. A field that declares nothing — a group, a has, a ref with no lookup —
promises nothing and is checked by name alone. `fields()` — where [[0083]] already
checks names — holds every declared value against what the action accepts for that
name, so a pick the schema cannot take does not compile, and the schema remains the
runtime gate for everything ([[0092]]).

**A zone changes what the form asks; a lookup changes what it answers.** The
teachable boundary, and a checkable one: a zone may add, remove and seed questions,
and a zone refresh never changes the value of a field path that survives it; only the
user — directly, or through a lookup they triggered — revises an answer. The cart
total is a zone. The picker and the postcode fill are lookups. A value the server
could derive at action time is neither: not collected, displayed.

**A looked-up ref's initial value is a selected option.** The split a native
select's `<option>` has always carried, and the whole of hydration: an edit form's
record initial emits through the form flavour of the remapper ([[0084]]) as
`{ value, label }` — what the pick wrote, and the display key's text — while the
store's own scalar passes through bare. On the client the pair splits where form
state is born: the value half seeds the form before it exists (the one moment
react-hook-form takes values without a fight — a write from a mount effect is
discarded, which was learned the hard way), and the label half rides the form's
initial context to the picker. Nothing normalizes after mount, and no request
resolves a label the producer already had.

## Consequences

- [[0097]]'s reserved vocabulary lands: `lookupVia` mints its nominal target and
  `E_LOOKUP_NOT_DESIGNED` retires.
- There is no generic endpoint surface, and that is a decision: every consumer
  surveyed sorted into the four request shapes, and the next need that will not sort
  is the earliest moment to revisit — with a real consumer in hand.
- `FieldBuilder` gains a value type parameter beside its name, on a `FIELD_VALUE`
  phantom each kind declares. `never` means nothing declared and keeps the name-only
  check, so a kind that has not opted in is untouched — and a renderer's primitives
  can type a remapped value exactly instead of `unknown`.
- [[0089]] is unchanged and now has a mirror: an option set is authored values on the
  field, a lookup is fetched records on a definition — which of the two an enum-
  shaped input uses is a fact about where its values live, not about the widget.
- The renderer's picker reads one hint for every looked-up input, relation or not —
  [[0097]]'s "any input could look up," now true.

## What this does not settle

**Dependent lookups.** A city lookup narrowed by a chosen country needs values from
the form projected into the request. The grammar is expected to be [[0094]]/[[0098]]'s
— the lookup declares params, the hint maps input names to them, the request carries
args — but it is undesigned until a consumer arrives.

**The preflight.** Live validation — the action invoked in validate-only mode,
reporting on named paths — was sorted out of the lookup on purpose and deserves its
own record.

**Lookups nobody owns.** Currencies, timezones, an external address API: records
with no owning resource suggest an app-level declaration with the same grammar.
Parked until one is real.
