# 0081. A zone declares what it needs, and the declaration is the projection

- Status: Accepted; amends [[0023]]
- Date: 2026-07-30

## Context

[[0023]] makes the URL the single source of truth for a zone's state, and that is what lets a filter
refresh be a GET at the page's own address. A form breaks it. A half-typed tax ID, a shipping
address and an array of basket lines cannot go in a query string — they are long, they are private,
and every proxy between the browser and the server would log them.

So a form zone needs a second state channel, and the question is what travels on it.

The prior art splits on whether the framework knows what a region depends on. Phoenix LiveView posts
the whole form and adds a `_target` naming the input that moved; Slack sends the entire
`view.state.values`; Filament's Livewire snapshot is every public property of the component, which is
why it needs a checksum. None of the three is careless — they post everything because they *cannot*
do otherwise. LiveView's `handle_event` is arbitrary Elixir and Filament's `$get` is arbitrary PHP
inside a closure, so the framework has no set to project against.

The systems that do declare, scope. SAP's `@Common.SideEffects` names `SourceProperties` and refreshes
only the declared targets. Power Automate's `x-ms-dynamic-values` binds named parameters to specific
fields. Laravel Nova is the instructive middle: `dependsOn` declares the sources on the target field
and Nova still posts the whole `FormData`, one request per dependent field — a declaration used for
triggering and not for scoping, which then needed `singleRequest()` bolted on to batch what should
never have been split.

## Decision

**A zone declares the field paths it reads, and that declaration is both the trigger and the request
body.**

```ts
zone('totals', { needs: ['lines', 'shipTo.postcode'] }, async (ctx, draft) => { … })
```

A change to any declared path refreshes the zone. The request carries those paths and nothing else.
One declaration, not a trigger list beside a projection — because a declaration used only for
triggering is a claim nothing checks, and the set that fires the zone then drifts from the set the
callback reads.

**Paths, never bare keys.** Fields nest ([[0068]]) and a repeater's rows are addressed by index, so
`shipTo.postcode` and `lines.0.quantity` have to be expressible. Microsoft shipped an entire second
generation of two extensions — `x-ms-dynamic-list` and `x-ms-dynamic-properties` — for no reason other
than that their first generation's parameter references were ambiguous. That is a cheap lesson to
take second-hand.

**A zone with an unfilled need is not called.** This is the whole of cascade sequencing and it
replaces the dependency graph that looks necessary. A region zone reads the country; a city zone reads
the country and the state. Changing the country clears the state, which leaves the city zone's need
unfilled, so it never asks — and an impossible country/state pair is never sent rather than being
guarded against. Neither zone is told the other exists.

**A partial that carries data is a POST; a partial whose state is in the URL stays a GET.** [[0023]]'s
header-on-the-same-address scheme is untouched for filters, sorting and pagination, because their
state is in the query string and the address remains the page's canonical description. A form zone has
nowhere to put a draft but a body, and a GET with a body is not a thing. The two request shapes are
distinguished by whether the zone accepts data, which is a property of the zone rather than a mode of
the host.

**Trigger granularity is the renderer's, inferred from the control.** Discrete controls — a select, a
checkbox, a date picker — refresh on change. Text-like inputs refresh on blur. Nothing about it
travels ([[0002]], [[0059]]).

This is not a refinement. A prototype logged **eleven requests for one hand-typed PAN number**, one
per character, because a text field fed a zone's needs with no blur gate. SAP infers the same split
from control type and never had the problem; Filament exposes `live(onBlur:)` and `live(debounce:)`
because it did.

## Consequences

- **The request body falls out of the declaration**, so there is no second concept and nothing to keep
  in step. A zone reading a path it did not declare receives `undefined` and reports a defect
  ([[0017]]) on the first request, rather than rendering a region that is quietly stale.
- **A region only ever sees what it asked for.** A tax-ID lookup is not sent the shipping address; a
  postcode change does not re-upload two hundred basket lines. Under whole-state posting every partial
  carries every private value in the form to a handler with no business reading it, on every keystroke.
- **No server-computed state is laundered through the client**, so there is nothing to sign. Livewire
  checksums its snapshot because it hands the browser the component's full state and takes it back;
  the projection is user-entered values only, untrusted by nature and expected to be.
- **An identical projection never refetches.** Comparing the serialized projection is enough, and it
  removes the no-op requests an edit that changes nothing would otherwise cause. This was measured:
  three keystrokes over an unchanged value produced two requests, not three.
- **A producer treats its projection as untrusted input**, because it is a request body from a
  browser. This needs saying only because it looks like a special case and is not — an impossible pair
  is invalid input, handled the way invalid input always is.
- **Nova's shape is avoided by construction.** The unit is the region, so one change is one request
  however many fields the region holds, and there is no batching flag to add later.

## What this does not settle

**Whether a zone's answer is cached against its projection.** Re-revealing a hidden region refetched
both its zones with identical arguments and got identical answers. Whether that is correct freshness
or waste has not been argued.

**Where a value read off the wire is coerced.** [[0015]] and [[0019]] make coercion a producer
primitive running one direction, at emit. A form reverses the flow: a projection and a submission are
JSON from a browser, and an uncontrolled checkbox yields the string `"on"` rather than `true` — which
in a prototype meant a boolean condition silently never matched. A submission has the action's schema
to coerce it ([[0083]]); a projection has nothing. Whether the coercion registry grows an inbound
direction, or a producer simply handles its own input, is a decision with a real case behind it and no
answer yet.

**Whether a zone states the paths it writes.** An explicit `produces` was built and then removed: a
client that must clear a region's stale values needs to know the region's boundary, and it cannot walk
the produced tree to find it — a `datalist` inside a zone has fields that write nothing, a `panel`
nests blocks that do, and a host can register kinds the client has never seen. It turned out to be
unnecessary because the form library unregisters a field when its input unmounts, which the zone's own
subscription to its needs is enough to notice. If a renderer without that property is ever built,
`produces` is what it will want.
