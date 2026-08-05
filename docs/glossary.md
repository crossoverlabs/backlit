# Glossary

The ubiquitous language of Backlit. A term defined here is settled: code, ADRs, and
prose use this word and no synonym. When a term changes, it changes here first.

A node has a kind, an authored thing has a name, and data identity travels as args.
Some terms are scoped: a term defined under a parent heading means what it means there —
the same word may mean something else under another parent.

## Global

### Kind

The discriminator that says what a node is — `view`, `zone`, `table` (ADR 0032). A node
has a kind, never a "type".

### Tone

The semantic meaning a colour conveys, never a literal colour: neutral, info, success,
warning, danger.

### Description

One line of supporting text — under a field's label or a node's title — declared once,
shown wherever its owner is.

### Target

Where a reference leads. A node's own identity sits flat on it; a reference to
something else nests under target — a relation targets a view (with what to read off
the related record), a form targets an action, a redirect targets a view.

A relation's display text comes from the field's own displayKey; its target carries
only where the link leads and the argsKeys that fill its params.

## Resource

A named collection of fields, and the authoring surface that views and actions attach
to. A resource is authoring-only — it is never a node and never crosses the wire; only
its name survives in the manifest (ADR 0012).

## View

A function of request context that produces a node tree, registered on a resource under
a name, and evaluated on each request (ADR 0033). Every view is the same kind of thing —
there are no subcategories of view. A view that declares params is scoped by them; a
view that declares none is complete on its own.

## Action

A schema and a handler registered on a resource under a name. An action validates its
payload against its schema and answers with a failure or a success response (ADR 0092).
Like views, actions are one kind of thing; params scope an action the same way they
scope a view.

### Payload

What a form sends and an action receives; once it survives the schema it is the
validated payload, and that is what reaches the handler.

### Failure

An action's failing answer — an ordinary value, never an exception: a code naming what
failed, and errors saying what is wrong.

### Error

One thing wrong with a payload: a message, and a path naming the control it lands on.
An error with no path is about the payload as a whole — an unexpected throw in the
handler surfaces as one.

### Success response

An action's succeeding answer — a bare, redirect, or refresh response, all at one
level, each optionally carrying notifications. A handler answers with exactly one.

## Params

The named, ordered params a view or action declares it needs in order to be scoped —
`params: ['parentId', 'id']`. A declaration names its params and never holds their
values. A view that declares none is complete on its own.

## Args

One invocation's values for the declared params, in declared order — exactly as a node
carries them and an address ends with them. Every arg arrives as an opaque string that
the resolver or handler interprets; Backlit never parses one. In a resolver or a
handler the args read back keyed by param name as `paramValues`.

### Args keys

The record keys a relation's link target carries to derive each link's args — one key
per declared param, in declared order, read off each record's data. A recipe for args,
never args themselves.

## Address

The triple `{ resource, view, args }` — everything needed to invoke a view (and
`{ resource, action, args }` for an action). The address is abstract: the protocol is
routing-free (ADR 0004) and how an address serializes into a URL is the host's business
(ADR 0023). An address is complete only when every declared param is filled.

### Key

The string form of an address — `resource/view/…args` — derived on demand, never
carried on the wire.

## State

Everything about a rendering that is not identity: filters, sort order, a calendar's
visible month. State travels in the query string, owned by the host, and never scopes
an address.

## Field

A declaration of one value on a resource. A field's kind says what the value is; its
name is the key the value travels under.

### Label

The display text a field is titled with, wherever it appears.

### Format

How a value reads — currency, email, a relative date. A format is a variant of the kind
(ADR 0001), semantics rather than presentation, declared per kind as a closed set.

### Hint

A presentation knob on a field, and only that: displayHint says how a value is shown
when read-only; inputHint says which control edits it. Each kind declares what its
hints accept — a boolean's are words like badge, a relation's are targets. A format is
not a hint.

### Option

One choice an enum field declares: a value, its label, and optionally a tone. A field's
options are the whole declared set.

### Cardinality

How many values a field holds — one or many. Chosen options and linked records alike
are the field's values.

### Primitive

A field, everywhere: fields are the primitives of the system, backend and frontend
alike. Primitives and blocks both have their components in a registry — a primitive's
component draws one field, as a display that shows it or an input that edits it.

## Node

One element of a rendered tree: anything that crosses the wire with a kind.

### Data

The property author-keyed values live under: what was fetched, keyed by field name.
Author-chosen keys never sit directly on a node — they live inside designated value
properties (data, initial values, a footer row's values); every other key on a node is
protocol-owned and flat.

## Block

An affordance the author places in a content slot — a table, a form, a panel. Whether a
block has slots of its own is a separate fact: a table has none, a panel does.

### Container block

A block that declares a slot of its own — panel, section, form, widget group.

### Widget

A family of blocks that present one small figure and sit together in a widget group.
Stat is the first.

### Slot

A named, closed region a container block declares. There is one kind of slot; the only
slot names in use are content and aside.

### Block metadata

The flat values a block carries about itself — title, description, badge, footnote —
each with an optional companion icon named like `titleIcon`. Where they sit is the
renderer's decision.

### Title

The heading text of a node, whatever the node's size.

### Badge

A short qualifier a block wears: text, with an optional tone and icon.

### Footnote

A closing line under a block's content.

### Peers

Fields declared to sit side by side on a datalist or a form. Each set of peers is one
horizontal grouping; a field named in none stands alone.

## Form

A block that collects values and submits them to one action as its payload.

### Initial values

The values a form opens with.

## Zone

A block boundary whose content comes from its own callback, refreshable on its own,
addressed by its name within a view. A zone may sit in any slot of the composition it
is declared in — but never inside what another zone's callback returns, because that
content does not exist until the fetch runs.

### Partial

A request for one zone of a view: the view's own address, marked with the zone header,
answered with the bare zone node.

## Producer

Anything a slot accepts: a builder that can produce a node. A builder with no slots
produces its node at once; one with slots first produces what sits inside them.

## Builder

The authoring object a factory returns, which becomes a node.

## Emit

The moment a builder produces its node — where structural invalidity throws and
remapping runs.

## Remapper

The kind-keyed map of functions that remap a fetched value into a wire-safe one; one
entry is a kind's remapper. Remap is the only verb for the operation.

## Defect

A value that could not be sent: reported, never fatal — rendering continues without it.

### Reporter

What a reported defect reaches: the author-facing callback that decides what happens —
warn, collect, or throw.

## Structural invalidity

A broken tree — a duplicate zone name, an unknown footer field, a missing remapper —
and it throws at emit. Bad data is never this; bad data is a defect.

## Resolver

The authored callback a view or zone runs on each request to produce its content.

## App

Everything registered under one admin: resources grouped into areas, plus navigation.
The app owns the resource namespace — names are unique across areas.

### Area

A named region of the app with its own resources and its own navigation — the unit the
shell swaps between. Areas exist for authoring and navigation, never for addressing.

### Navigation

The authored list of entries an area shows. Each entry is a label pointing at an
address — a resource and a view without params.

### Manifest

What the client boots from: preferences, areas, and the extensions installed — answered
without loading a single resource.

### Preferences

App-wide presentation the shell reads: title, logo, colors.

## Extension

One thing per side, installed under one name: a server half the app runs once, and a
client half declaring what it draws. The halves are matched by name.

### Parity

The check that an extension's two halves agree — a warning when one side has what the
other lacks, or their versions differ.

## Host

The application Backlit is mounted into — one party seen from two sides: it mounts the
routes and owns the URL scheme on the server, and composes the shell and supplies the
router in the browser.

## Renderer

Anything that consumes the Backlit protocol and creates a UI from it.

## Web renderer

The renderer Backlit ships for the web.

### Client

The fetch client the web renderer speaks to the host's API through — the manifest,
views, zones, and actions. A missing view is a not-found, answered with null; a fetch
error throws.

### Shell

The wrapper every Backlit screen sits in: a sidebar, and the page content beside it.

### Page

The component that renders one view at an address.

### Registry

A kind-keyed map of components, carrying its own fallback.

## Coss

The design system Backlit's UI is composed of — vendored in by copy, never a
dependency; one instance, one theme, shared with the host.

## Retired terms

| Retired                                 | Say instead                    |
| --------------------------------------- | ------------------------------ |
| row view, record view, detail view      | view with params               |
| row action                              | action with params             |
| collection view, collection action      | view, action (without params)  |
| row id, `rowId`                         | the `id` param                 |
| `needsRow`                              | declares params                |
| view id, action id, zone id, field key  | name                           |
| node type                               | kind                           |
| qualified name (`customers.create`)     | address                        |
| heading (of a field)                    | label                          |
| help text, supporting line              | description                    |
| option set                              | options                        |
| standing, severity                      | tone                           |
| host (as the view + zone tier)          | views and zones                |
| columns (a block's declared fields)     | fields                         |
| rows (as layout), runs                  | peers                          |
| authored slot, produced slot            | slot                           |
| heading (of a node)                     | title                          |
| strip                                   | widget group                   |
| walk, terminal (of the tree)            | recursion over nodes with slots |
| header (the structured bundle)          | block metadata, flat           |
| footer (of a panel)                     | footnote                       |
| band, surface                           | renderer's concern             |
| partial request/response, single-zone request | partial                  |
| invalidate, refetch (in prose)          | refresh                        |
| the producer (as the server side)       | the SDK, or "at emit"          |
| convert, coerce, normalise              | remap                          |
| draft                                   | initial values                 |
| submission, input                       | payload                        |
| notice, toast (in prose)                | notification                   |
| refusal                                 | failure                        |
| issue                                   | error                          |
| outcome                                 | success response               |
| fault                                   | error (no specific message)    |
| menu                                    | navigation                     |
| item (of navigation)                    | entry                          |
| boot payload                            | manifest                       |
| application, consumer, embedding app    | host                           |
| transport                               | client                         |
| frame (in prose)                        | shell                          |
| cold skeleton, held content             | skeleton, loading state        |
| token (of the theme), token contract    | CSS variable                   |
| icon token                              | icon name                      |
| themability defect                      | bug (a hardcoded colour)       |
| meta (on a node)                        | flat — author keys live in data |
| params (as an invocation's values)      | args                           |

"Row" now means one thing only: a row of data in a table.
