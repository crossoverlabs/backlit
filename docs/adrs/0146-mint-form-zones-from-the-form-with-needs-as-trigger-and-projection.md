# 0146. Mint form zones from the form, with needs as trigger and projection

- Status: Accepted; builds on [[0081]] and [[0082]]
- Date: 2026-08-19

## Context

Some form regions only the server can produce: fields that appear,
disappear, or change label with another value (a region select per
country), display the server computes (order totals with private
pricing), and multi-field read-only answers (a registry lookup card).
Dependent option lists do not need this machinery — a field whose options
follow another value keeps its structure, and gets its own mechanism.
[[0081]] designed `needs` for zones; the form side was unbuilt. A zone's
input is current form data, and this data cannot ride a URL, so a form
partial is a different request shape from the URL-state partial of [[0023]].

## Decision

The form mints its zones: `formBuilder.zone(name, needs, resolver)`. The
`needs` paths compile against the action's input, the same binding
`fields()` uses ([[0083]]).

`needs` is the trigger and the projection in one list. A change to any
needed path refreshes the zone. The refresh is a POST whose body carries
the needed paths, nested as declared, and nothing else. A zone with an
unfilled needed path is not called. A concealed zone does not fetch.
Discrete inputs trigger on change; text inputs on blur.

`produces` — the field paths the zone's content writes — is derived at
emit from the fields the resolver returned. The author never writes it.

The cascade-clear rule: when a needed path changes, every produced value
is set to its field's empty value immediately, before the answer returns.
The answer refills. Clearing means the empty value, not removal of the
field — a removed registration lets a still-mounted input donate its DOM
value back to the store. The clear runs only on a change, never on the
mount run: a mount clear would wipe an edit form's initial values.

Answers apply last-wins per zone. A response that arrives after a newer
request started is dropped.

The standalone `zone()` export becomes `view.zone()`. The URL-state zone
keeps its whole job; the rename makes every zone name its owner.

## Consequences

- The author writes `needs` and a resolver. Projection, produces, and
  staleness are machinery.
- A stale dependent value is unrepresentable: it is cleared at the change.
  If the fresh content does not include its control, the DOM payload does
  not include it ([[0145]]).
- Private inputs stay private: the totals zone receives a projection and
  returns finished display; prices never reach the client.
- Chained zones need no knowledge of each other. Country to region to
  city works as two independent zones whose needs overlap.
- The current-form-data partial is a new request shape beside the URL
  partial, and hosts must route both.
