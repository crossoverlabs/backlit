# 0123. Register search state as atoms on scopes

- Status: Accepted; generalizes [[0022]]; state scopes from [[0021]]
- Date: 2026-08-15

## Context

Filters register on a view or a zone ([[0022]]). Tables now need pagination
and sorting. This state has the same needs as filters: a name in the URL, a
parse on the server, and a refresh boundary. A separate mechanism for each
kind of state would multiply the rules.

A design that infers the scope from the position of a control was examined
and rejected. A partial request resolves one scope and does not see
placement, so a parse call cannot derive its namespace. A parse call in the
wrong scope would read the wrong namespace, and no error could point to the
cause.

## Decision

All search state is a state atom. Filters, pagination, and sorting are the
first three kinds. An extension can add a kind.

- An atom is a stateless definition: `defineFilters`, `definePaginator`,
  `defineSorter`. An atom holds no identity. One definition can register on
  two scopes and gives two independent states.
- A view or a zone registers atoms:
  `resource.view('orders', { filters, paginator }, ...)`. Registration binds
  the atom to the scope. The object key is a code-side handle only and never
  reaches the URL.
- The scope returns a binding: `view.state.filters` is the atom together
  with its address. Builders accept bindings only. A raw atom does not
  place, and the type refuses it.
- One call parses a whole scope: `ctx.parse(view)` returns typed values for
  each registered atom. The callback parses first, queries its data, and
  then builds its nodes.
- The server resolves a control under its scope and writes the full address
  on the node. The client reads the address from the node and does not
  derive it from the tree.

Parsing has three layers:

1. The spelling layer converts the query string to nested objects
   ([[0111]]).
2. The context divides that state by atom kind and scope, and gives each
   atom its part.
3. Each atom kind parses its part with its own rules, through a `PARSE`
   symbol. Parsing drops what the definition does not declare.

## Consequences

- One mechanism serves every kind of search state. An extension adds a
  kind, not a mechanism.
- Two tables in one zone register two paginators. A sort on one table
  refreshes the zone, and the other table renders again at its kept state.
- A zone callback reads view-level state through the view binding, on full
  and on partial requests.
- The URL shape of this state is a separate decision ([[0124]]).
