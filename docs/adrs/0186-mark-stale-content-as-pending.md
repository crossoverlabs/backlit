# 0186. Mark stale content as pending

- Status: Accepted; builds on the previous-content rule of [[0043]]
- Date: 2026-09-17

## Context

A change of a filter, a segment, a sort, or a page is a new request for the same
view or the same zone. `useView` and `useZone` keep the previous response on
screen until the new response arrives. This is correct. The controls stay
mounted and the layout does not move.

Nothing on screen says that the content is old. A person clicks a segment, sees
the same rows, and cannot know that a request is in progress.

A control must stay usable during the request. A person who clicks a segment and
then a second segment must not wait for the first response. Thus the answer
cannot remove a part of the page and show a spinner in its place.

Other products agree on one pattern. The MUI Data Grid shows a skeleton when it
loads with no rows, and keeps the rows below a thin progress bar when it loads
with rows. The React documentation keeps the old results and dims them, and it
delays the dim so that a fast response shows no change. Linear needs no pattern,
because its filters read local data. A Backlit view is a server response, so
Backlit cannot do the same.

One filter can change many blocks. A dashboard can hold six widgets and a table
below one filter bar. One spinner or one progress bar for each block is seven
animations for one event.

## Decision

### Two states with two names

- **Loading.** There is no content yet. The view page shows its spinner. This
  state does not change.
- **Pending.** Old content is on screen and a new response is on its way. This
  decision adds this state.

A request is pending when the query shows placeholder data and is fetching. A
refetch of the same request is not pending. A refetch occurs when the window
gets focus again, or when a zone is refreshed. Its content is current until the
response says otherwise, and a dim on each window focus is noise.

### A scope owns the state

A pending scope is a view page or a zone. `PendingScope` is a component of
`@backlit/ui`. It does two things.

- It provides the flag through `PendingContext`. The value of a scope is true
  when the scope is pending or when the scope above it is pending.
- It reports to the pending bar of the app while it is pending.

The scope draws nothing and adds no element. The content of a zone stays a run
of siblings in the layout of its parent.

### The context carries the fact, and each component decides its wait

The context and the report carry the fact at once and with no delay. How long
to wait before a person sees a change is a presentation decision. Each
component that shows the state decides for itself.

- `PendingRegion` starts its dim 200 ms after `pending` becomes true, with a
  CSS transition delay. It needs no state. `aria-busy` and the pointer-events
  block apply at once, because the content is stale from the first moment.
- `PendingBar` shows the bar and says "Loading" 200 ms after the first scope
  reports. It holds one local timer.

A response that arrives before 200 ms changes nothing on screen and makes no
announcement.

### The app has one progress bar

`PendingBar` is fixed to the top edge of the window, above the shell and above
each dialog. A page and a zone have no visible boundary, so a bar at the edge of
one of them has no clear place. One fixed place is where a person learns to
look.

The bar shows while one or more scopes are pending. Six zones below a pending
view show one bar. `BacklitProvider` mounts the bar, so each host gets it with
no code, and a view in a dialog reports to the same bar.

The bar is decoration. A polite live region next to it says "Loading". The
region is not `role="status"`, because the banner of the shell is the status
region of the page ([[0108]]).

### Blocks read the state with one hook

`usePending()` returns the flag of the nearest scope. There are three kinds of
block.

- A **data block** reads the hook and puts its content in a `PendingRegion`.
  The table, the widget, the datalist, the record list, the item list, the
  timelines, and the charts are data blocks.
- A **control block** does not read the hook. The filter bar, the segments, and
  the pagination are control blocks. They stay sharp and usable.
- A **container block** does not read the hook. The panel, the section, the
  group, and the tabs are container blocks. A container that dims also dims the
  controls inside it.

The renderer knows which kind a block is. The protocol does not change
([[0002]]).

### The design system gets two parts and no context

- `PendingRegion` takes `pending` and children. When `pending` is true it dims
  the children, sets `aria-busy`, and stops pointer events. A click on a stale
  row can open a record that the new response does not contain. The region has
  no spinner and no progress bar. The region is a `div` by default, and it takes
  `render` where a `div` is not permitted.
- `Progress` is a progress bar on the Base UI primitive, taken from the coss
  library. A `value` of `null` is the indeterminate state.

The design system receives the state as a prop. It does not know how Backlit
fetches.

### Each block decides what is stale

A data block puts only its data in the region. The table block makes its body
and its footer a region each, with `render={<TableBody />}` and
`render={<TableFooter />}`. The header holds the sort controls, so it stays
outside. There is no `pending` prop on `Table`.

### One animation for the app

A block only dims. The dim is one opacity transition. The pending bar is the
only part that moves. With reduced motion, the bar does not move and the dim has
no transition.

## Consequences

- A person sees a response to each click. The clicked control changes at once,
  the data below it dims after 200 ms, and the bar shows at the top of the
  window.
- Each control accepts a click while the data is pending: the filter bar, the
  segments, the pagination, and the sort controls of a table header.
- `useZone` now returns the React Query result, the same as `useView`. It
  returned a shaped response before. The zone block reads the response, the
  failure, and the pending state from the query, so no hook computes a value
  that React Query already gives.
- A new block kind, or a block of an extension, opts in with one hook call and
  one wrapper. A data block that does not opt in shows stale content with no
  mark, which is the behaviour of today.
- An explicit refresh of a zone shows no pending state, because it is a refetch
  of the same request.
- The first change covers the table block and the widget block. The other data
  blocks follow.
