# Glossary

This file defines the standard terms for Backlit. Use these terms in code, ADRs, and
other documents. Do not use a different term for the same concept.

## Global terms

### Kind

The value that identifies a node category, such as `view`, `zone`, or `table`.

### Tone

The meaning of a color. The values are neutral, info, success, warning, and danger.

### Description

Short text that gives more information about a field or node.

### Target

The view or action that a reference points to. A relation targets a view. A form targets
an action. A redirect targets a view.

## Resource

A named set of fields. Views, actions, and lookups are registered on a resource. A
resource is part of the SDK authoring API. It is not a protocol node.

## View

A resolver that returns a node tree. A view is registered on a resource and runs for
each request. A view can declare params.

## Action

A schema and a handler that are registered on a resource. An action validates a payload
and returns a response.

### Payload

The data that an action receives. The schema validates the payload before the handler
receives it.

### Response

The value that a view, zone, action, or lookup returns. The contract defines the
success, redirect, refresh, and error response kinds. The SDK defines which response
kinds each producer can return.

Every response has a `kind` and an HTTP status, and can have notifications. The `kind`
says what happened. Content is not an outcome: a view, zone, or lookup node is in a
success response, and `node.kind` says which content came back.

### Success response

A response with `kind: 'success'`. It can contain a view, zone, or lookup node. A
success response without a node reports that an operation completed.

### Redirect response

A response with `kind: 'redirect'`. Its target is a Backlit view address or an external
URL.

### Refresh response

A response with `kind: 'refresh'`. It names zones to refresh. If it does not name a
zone, it refreshes the complete view.

### Error response

A response with `kind: 'error'`. It has a valid HTTP `4xx` or `5xx` status and an
application-specific code. It can also contain user or field errors.

A missing address answers with status `404` and one code per segment that can miss:
`E_RESOURCE_NOT_FOUND`, `E_VIEW_NOT_FOUND`, `E_ACTION_NOT_FOUND`, `E_LOOKUP_NOT_FOUND`,
and `E_ZONE_NOT_FOUND`. A request body the host cannot read answers with status `400`
and code `E_INVALID_BODY`.

### Fallback state

What a renderer shows in place of content when a request answers with an error
response. A view renders it in the page's content area, a zone inside its own
region, a lookup inline in its picker. The state words itself from the response
status.

### Banner

The shell's surface for ambient conditions: the server unreachable, the connection
gone. The banner store holds keyed entries; a source reports an entry when its
condition starts and clears it when the condition ends. A failure with its own
surface never uses the banner.

### Error

One problem in a payload. An error has a message and can have a path. The path identifies
the related form control.

### Notification

Text that a renderer shows after a response. It can include a title and tone.

### Storage

An SDK capability on the request context. The host provides its implementation.
Storage is not part of the protocol. Its API semantics are not yet defined.

## Params

The ordered names that a view or action declares. For example:

```ts
{
  params: ["parentId", "id"];
}
```

Params contain names, not request values.

## Args

The request values for declared params. Args use the same order as the params. Each arg
is an opaque string. Backlit does not parse it.

### Args keys

Record keys that a relation uses to create args for a target view.

## Address

The values that identify a view or action:

```ts
type ViewAddress = { resource: string; view: string; args: string[] };
type ActionAddress = { resource: string; action: string; args: string[] };
```

The host converts an address to a URL.

### Key

The string form of an address, such as `resource/view/...args`. The SDK creates it when
it is needed. It is not part of protocol data.

## State

Values that affect a view but do not identify it. Examples are filters, sort order, and
a visible calendar month. State uses the query string.

## Field

A declaration for one resource value. The field name is the data key. The field kind
defines the value category.

### Label

The visible name of a field.

### Format

The semantic format of a value, such as currency, email, or relative date.

### Hint

An optional display or input preference. `displayVariant` controls read-only display.
`inputVariant` controls the input control.

### Option

One allowed enum value. An option has a value, a label, and an optional tone.

### Cardinality

The number of values that a field accepts. The value is `one` or `many`.

### Primitive

A field component. A display primitive shows a field value. An input primitive edits a
field value.

## Node

One element in protocol data. Each node has a kind.

### Data

Values that use field names as keys. Author-defined keys must be inside a data property,
initial values, or another property that is defined for values.

## Block

A node that an author can add to a content slot. Examples are table, form, and panel.

### Container block

A block that has a slot. Group, panel, section, form, and widget group are container
blocks.

### Group

A chrome-free container for blocks that belong together. The renderer arranges its
children from the width available to the group.

### Widget

A small data block. A stat is a widget. Widgets can be in a widget group.

### Slot

A named region in a container block. The current slot names are `content` and `aside`.

### Block metadata

Optional block information such as title, description, badge, and footnote.

### Title

The main text for a node.

### Badge

Short status text with an optional tone and icon.

### Footnote

Text after the main block content.

### Peers

Fields that the renderer puts on the same horizontal line.

## Form

A block that collects values and submits them to one action.

### Initial values

The values that a form contains when it opens.

## Zone

An independent refresh unit inside a page. A resource defines a zone, and a view or
another zone embeds it. A zone has its own resolver, params, and authorization. A
zone can be inside another zone at any depth.

### Zone ID

The ID of one embedded zone. By default, it is the resource, the zone name, and the
args, joined with `_`, such as `todos_list_42`. An explicit ID from the author
replaces the default ID. The ID is the zone's namespace in the URL.

### Zone request

A request and response for one zone. The request goes to the zone's own address: its
resource, name, and args. It does not use the view address and does not run the view
resolver. The response contains the zone node.

## Producer

A builder or zone that can produce a node for a slot.

## Builder

An authoring object that produces a node or response.

## Respondable

An SDK type for a builder that creates a protocol response.

## Produce

To create a protocol node from a builder. The SDK checks the node structure and remaps
values during this operation.

## Remapper

A function that converts a fetched value to a protocol-safe value. Each field kind has
a remapper.

## Defect

A value that the SDK cannot add to protocol data. The SDK reports the defect and
continues without that value.

### Reporter

A callback that receives defects. It can warn, collect the defects, or throw an error.

## Invalid structure

An invalid node tree, such as duplicate zone names or an unknown footer field. The SDK
throws an error when it produces the tree.

## Resolver

A callback that loads data and returns content for a view, zone, or lookup.

## App

The resources, areas, navigation, preferences, and extensions registered for one Backlit
admin interface.

### Area

A named set of resources and navigation entries.

### Navigation

The entries that an area shows. Each entry points to a complete view address.

### Manifest

The startup data for the client. It contains preferences, areas, and installed
extensions.

### Preferences

App-wide display settings such as title and logo. The host controls colors through CSS
variables.

## Extension

A server module and a client module that use the same extension name.

### Parity

A check that the server and client use the same extensions and versions.

## Host

The application that mounts Backlit. The host owns the server routes, URL structure,
and router. It mounts the Backlit shell.

## Renderer

Software that reads Backlit protocol data and creates a user interface.

## Web renderer

The Backlit renderer for web applications.

### Client

The fetch client used by the web renderer. It requests the manifest, views, zones,
actions, and lookups from the host API.

### Shell

The Backlit page wrapper. It contains the sidebar and page content.

### Page

The component that renders one view address.

### Registry

A map of node kinds to components. Each registry has a fallback component.

## Coss

The design system used by the Backlit UI. Its components are copied into the design
system package.

## Terms not to use

| Do not use                                     | Use                               |
| ---------------------------------------------- | --------------------------------- |
| answer                                         | response                          |
| answers with                                   | returns or responds with          |
| answer vocabulary                              | response types                    |
| failure                                        | error response                    |
| refusal                                        | rejection                         |
| issue                                          | validation error or error         |
| outcome                                        | response                          |
| notice or toast in general text                | notification                      |
| wire                                           | protocol data                     |
| emit                                           | produce                           |
| seam                                           | extension point or interface      |
| ride                                           | include or contain                |
| shape                                          | structure                         |
| carry                                          | include or contain                |
| land                                           | add or implement                  |
| speak or say for protocol behavior             | use, define, or return            |
| mint                                           | create                            |
| affordance                                     | feature or control                |
| grammar                                        | API rules                         |
| thesis                                         | design principle                  |
| surface                                        | API or UI                         |
| channel                                        | mechanism                         |
| tier                                           | level                             |
| plumbing                                       | internal implementation           |
| sharp edge                                     | known risk                        |
| trap                                           | rejected approach                 |
| honest                                         | accurate                          |
| bought, paid, or cost as a design metaphor     | enabled, required, or trade-off   |
| climb, hill, uphill, downhill, or crest        | design or implementation progress |
| battery                                        | default implementation            |
| box                                            | release scope                     |
| appetite                                       | time limit                        |
| held or parked                                 | deferred                          |
| row view, record view, or detail view          | view with params                  |
| row action                                     | action with params                |
| collection view or collection action           | view or action without params     |
| row id or `rowId`                              | the `id` param                    |
| `needsRow`                                     | declares params                   |
| view id, action id, or field key               | name                              |
| node type                                      | kind                              |
| qualified name such as `customers.create`      | address                           |
| heading for a field                            | label                             |
| help text                                      | description                       |
| option set                                     | options                           |
| standing or severity                           | tone                              |
| columns for a block declaration                | fields                            |
| rows for layout                                | peers                             |
| heading for a node                             | title                             |
| strip                                          | widget group                      |
| partial, partial request, or partial response  | zone request                      |
| invalidate or refetch in general text          | refresh                           |
| convert, coerce, or normalise for field values | remap                             |
| draft                                          | initial values                    |
| submission or input for action data            | payload                           |
| menu                                           | navigation                        |
| navigation item                                | navigation entry                  |
| boot payload                                   | manifest                          |
| frame                                          | shell                             |
| token for a theme value                        | CSS variable                      |
| icon token                                     | icon name                         |
| themability defect                             | hardcoded-color bug               |
| params used as request values                  | args                              |

In this project, a row is one record in table data.
