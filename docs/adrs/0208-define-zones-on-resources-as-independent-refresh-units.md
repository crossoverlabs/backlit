# 0208. Define zones on resources as independent refresh units

- Status: Accepted; supersedes [[0056]]; changes [[0021]], [[0023]], [[0061]],
  [[0118]], and [[0124]]
- Date: 2026-10-01

## Context

Today a view defines its zones inside its resolver. A zone request runs the view
resolver, finds the zone in the tree, and runs only that zone callback ([[0056]]). A
zone cannot contain another zone, because the server must run the outer callback to
find the inner zone.

This model fails when a part of the UI needs its own refresh and does not know where
it is used. Example: an extension adds a todo list. A click on a todo refreshes the
list. The list must be a zone. If a host view puts the list inside one of its own
zones, the list does not work.

Nested zones in the current model are possible, but each request must run all outer
zone callbacks to find the inner zone. The server then discards their output.

Other frameworks give each refresh unit its own address. A Turbo Frame with a `src`
requests its own URL. A nested Livewire component has its own update request. The
server goes to the unit directly, and nesting has no cost.

## Decision

A zone is an independent refresh unit inside a page. It is not a unit to divide a UI
into components. A list of todos is one zone. One zone for each todo is incorrect use.

### Definition

A resource defines a zone, next to its views and actions. A zone declares params in
the same way as a view ([[0094]]):

```ts
export const todoList = resource
  .zone('list', ['project'])
  .use(async (ctx, zone, initial?: { project?: Project; todos?: Todo[] }) => {
    const id = ctx.paramValues.project
    const project = initial?.project ?? (await projects.find(id))
    const items = initial?.todos ?? (await todos.forProject(id))

    return blocks.section(project.name).setContent([...])
  })
```

A zone can register state atoms, as a zone does today ([[0123]]).

### Embedding

Any view or zone can embed a zone, at any depth:

```ts
blocks.embed(todoList, [project.id])
```

On a view request, the view resolves each zone that it embeds in the same response.
There is no second request.

### Initial data

A host can give initial data to a zone:

```ts
blocks.embed(todoList, [project.id]).withInitialData({ project })
```

- The resolver gets the initial data as its third argument. The SDK applies no rules
  to it.
- The zone decides what to do with the initial data. It can use all of it, use a part
  and load the rest, or ignore it. A zone with filters or pagination can ignore it.
- On a zone request, the initial data is `undefined`. The zone must be able to load
  everything from its args.
- The output of a zone must be the same with and without initial data. Initial data
  only removes queries.
- Initial data stays in the server process. It is not sent on the wire.
- The type of the third argument of the resolver sets the type of `withInitialData`.

### ID

Each embedded zone has an ID. By default, the ID is its resource, its name, and its
args, joined with `_`:

```
todos_list_42
```

The `/` character is for addresses only, so the ID does not use it.

- The ID does not include the position of the zone or the IDs of its parents.
- When a page embeds the same zone with the same args two times, the author gives an
  explicit ID to one of them: `blocks.embed(todoList, [42]).setId('done_todos')`. An
  explicit ID replaces the default ID. It is not added to it.
- An ID and each arg must use only the characters `A-Z a-z 0-9 _ -`, the same
  characters as a zone name. Another character throws an error.
- Two zones can produce the same default ID when their names contain `_`. For
  example, resource `newsletter_settings` with zone `list`, and resource `newsletter`
  with zone `settings_list`. The server never parses an ID back into its parts, so
  this is acceptable. The duplicate check finds the collision when both zones are on
  one page.

### Duplicates

A view request resolves all zones at all depths, so the server sees all IDs. Two
zones with the same ID throw `E_DUPLICATE_ZONE`.

### State

The state of a zone is in the page URL. Its namespace is the zone ID:

```
?f[todos_list_42][status]=open&p[todos_list_42][page]=2
```

The rule of [[0124]] continues to apply to the ID: an ID that equals a view-scope field
name of the same kind throws an error.

### Zone node

The zone node carries its ID and its address: the resource, the zone name, and the
args. The client uses the address to request the zone again, and the ID as the state
namespace.

A control node in a zone (a filter bar, a paginator, a sorter) carries the address of
the endpoint that resolved it, in an `address` field with a `kind` of `view` or
`zone`. The `zone` field of the control holds the zone ID.

### Zone request

A zone request goes to the zone directly. It does not run the view resolver. The
request carries the resource, the zone name, the args, the zone ID, and the URL state
of the page. The ID travels in the `X-Backlit-Zone-Id` header, because the server
cannot compute an explicit ID from the address. The host decides the route of a zone
request ([[0023]]).

A zone that does not exist answers with `E_ZONE_NOT_FOUND`, in the same way as a view
that does not exist ([[0107]]).

### Authorization

- An embedded zone runs inside the request of the view or zone that embeds it.
  Middleware does not run for it, and its `public()` flag is not checked.
- A zone request runs the middleware, and the zone's own `public()` flag applies
  ([[0204]]). A zone is private by default, as a view is.
- A middleware cannot answer a zone request with a zone. It can answer with a redirect
  or an error.

### Refresh

An action refreshes a zone by its ID. For the default ID, the action gives the zone
and its args. For an explicit ID, it gives the ID:

```ts
return ctx.refreshZone(todoList, [todo.projectId])
return ctx.refreshZone('done_todos')
```

The refresh response carries the IDs. The client refreshes each zone whose ID is equal
to one of them. It never matches a part of an ID, because a default ID can be the start
of a different default ID (`todos_list_42` and `todos_list_42_7`).

`ctx.refresh()` continues to refresh the complete view. A view refresh resolves its
zones again.

## Consequences

- A zone can contain other zones at any depth. A zone request never runs a parent.
- An extension can define a zone, and any view can embed it.
- A zone cannot use data that the view resolver loaded through a closure. It loads its
  own data, or it gets the data from the host as initial data.
- Each zone is an endpoint, and its refresh request must pass its own authorization.
- The view-local `blocks.zone()` builder, the tree search for a zone (`RESOLVE_FOR`),
  `ctx.zone`, and the `X-Backlit-Zone` request on the view address are removed.
- `ctx.refreshZones(names)` ([[0118]]) is replaced by `ctx.refreshZone()`.
- The URL namespace of a zone changes from its name to its ID.
- The control nodes replace their `resource`, `view`, and `args` fields with `address`.
- Form zones ([[0146]]) are not part of this decision.
