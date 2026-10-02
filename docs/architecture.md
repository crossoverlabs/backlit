# Architecture

This document gives a short description of Backlit. The glossary defines all project
terms. ADRs contain the full decisions. The migration checklist lists decisions that
are not yet implemented.

## System structure

Backlit has two main parts:

- The SDK lets authors define admin interfaces as node trees.
- Renderers read the protocol data and create a user interface.

Backlit provides methods, not an HTTP server. A host mounts these methods, owns the URL
structure, and integrates the Backlit shell.

The main packages are:

- `contract`: TypeScript protocol types
- `sdk`: builders, resources, and runtime logic
- `ui`: the web renderer
- `design-system`: copied Coss components
- `calendar`: the first extension

`apps/playground` is the reference host.

## Protocol

Protocol data contains nodes. Each node has a kind. The protocol contains only data
that a renderer cannot infer. A Backlit address does not contain a route or URL. An
external redirect response contains its destination URL.

The protocol defines success, redirect, refresh, and error responses. Every response
has a kind and HTTP status. It can also have notifications. A view, zone, or lookup
node is in a success response.

One error response type contains a valid HTTP `4xx` or `5xx` status and an
application-specific code. The contract defines the response kinds. The SDK defines
which response kinds each producer can return.

The SDK exposes host-provided storage through the request context. Storage is not part
of protocol data. Its API semantics need a separate decision.

Protocol properties and author-defined values are separate. Author-defined keys are
inside `data`, initial values, or another value property. They are not direct node
properties.

## Resources and fields

A resource is a named set of fields. Views, actions, and lookups are registered on a
resource. Resources are part of the SDK and are not protocol nodes.

A field is declared once on a resource, or on its own with `fields`. Blocks select
resource fields with `pick()`. A field is the one declaration of how a value is
converted, drawn, and edited: its kind, its display and input variants, their
parameters, and its link. The SDK converts a raw value through its field when it
produces nodes. A renderer primitive takes a field node and a value and needs nothing
else.

Each block decides where its field nodes travel. A table and a record list put the
field nodes on the block once and the values on each row. An item list puts a field
node beside each value on the row. The placement is the block's own contract. It is
not a Backlit concept: nothing in the contract, the SDK, or the renderer enforces one
placement, and an extension block can put its field nodes where its rows need them.

Built-in field kinds are text, number, boolean, date, enum, ref, has, and group. An
extension can add a field kind through interface merging and a factory macro.

A ref points to one related record. A has field points to a set of related records. A
relation can target a view. The compiler checks that the relation supplies all target
params.

## Views, actions, and addresses

A resource can have named views and actions. Each view or action can declare params. A
view or action without params has a complete address.

A view resolver runs for each request. It loads current data and returns content.

An address identifies a view or action:

```ts
type ViewAddress = { resource: string; view: string; args: string[] };
type ActionAddress = { resource: string; action: string; args: string[] };
```

The host converts an address to a URL. Args identify the requested data. The request
body contains the action payload. The query string contains view state.

An action validates its payload before it calls the handler. The handler receives the
validated payload and returns a response. An error response can include user or field
errors. A successful action response can include notifications and one redirect or
refresh instruction.

## Node production

A builder produces a node through an internal symbol. A producer is any value that a
slot accepts. A producer with slots first produces its child nodes.

The SDK treats two error categories differently:

- An invalid node structure throws an error.
- An invalid field value is a defect. The SDK reports it and continues without the
  value.

A remapper converts fetched values to protocol-safe values. A block can override its
remapper. A host can also register a global remapper for a data-source requirement.

## Blocks

A block is content that an author adds to a slot. A container block has one or more
slots. Widgets are small data blocks that can be in a widget group.

Backlit includes table, record list, item list, panel, section, group, datalist,
callout, form, form-fields, widget group, and stat blocks.

A block that reads every row through one set of fields declares them with `fields`.
The `peers` property identifies fields that share one line. Block metadata is flat and can include title, description, badge, footnote,
and related icons.

## Zones

A zone is an independent refresh unit inside a page. It is not a unit to divide a UI
into components. A resource defines a zone with params, a resolver, and its own
authorization. A view or another zone embeds it, at any depth. A host can give initial
data to a zone, and the zone decides how to use it.

By default, the zone ID is the resource, the zone name, and the args, joined with `_`.
An explicit ID from the author replaces the default ID. The zone's URL state uses the
zone ID as its namespace.

A view request resolves all zones that the view embeds, with no middleware for them.
A zone request goes to the zone's own address, runs the middleware, and does not run
the view resolver. The response contains only the zone node.

The planned form-zone properties `needs`, `produces`, and `reveal` are deferred until
the zone update.

## Forms

A form collects values and submits them to one action. Its fields are checked against
the action schema at compile time.

A form starts with its initial values. The DOM owns later values. React Hook Form keeps
the form state and validation state.

Submit and clear settings contain button text. A group field uses an object value for
display and payload data. Enum options are declared once and reused.

## App, manifest, and extensions

The app groups resources into areas and owns the resource names. Resources load only
when a request needs them.

Navigation is declared by the author. Each navigation entry points to a complete view
address.

The manifest contains preferences, areas, and installed extensions. The app can create
it without loading a resource.

An extension has one server module and one client module. Both modules use the same
name. The client checks extension parity when it loads the manifest. The calendar
extension tests field kinds, builders, remappers, and component registries.

## Renderers

A renderer reads protocol data and creates a user interface. The web renderer uses
registries for primitives, blocks, and icons. Each registry has a fallback.

The node dispatcher renders a node tree. A page renders one view address. The shell
contains the sidebar and page content. The host supplies link and navigation functions.

The client requests the manifest, views, zones, actions, and lookups. TanStack Query
manages caching and refresh operations.

## Design system

The UI uses copied Coss components. The host and Backlit use one design-system package
instance. The host changes the theme through CSS variables. Hardcoded colors are bugs.

The host compiles one stylesheet for all packages that add classes to the page. An
extension does not provide a separate compiled stylesheet.

## Hosts

A host mounts Backlit methods under its own URL structure. It also supplies the client
router and mounts the Backlit shell.

The reference address format is `resource/view/...args`. The client forwards args
without parsing them. The playground uses Hono, TanStack Router, and JSON data files.
