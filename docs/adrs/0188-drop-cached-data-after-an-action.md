# 0188. Drop cached data after an action

- Status: Accepted; amends the refetch of [[0092]] and [[0118]]
- Date: 2026-09-18

## Context

The client caches one entry for each view and zone request, keyed by the
address and the search values. A list with segments thus has one entry for
each segment a person visited.

An action changes data on the server. After it, the client invalidated every
entry under the `backlit` prefix. An invalidation marks an entry as stale and
refetches the entries that are on screen. The entries that are not on screen
stay in the cache with their old content.

A stale entry is shown first and refetched after. Thus a person who added a
subscriber and then opened the Pending segment saw the list and the counts
from before the action, and then a change to the list and the counts from
after it. The pending state of [[0186]] did not mark the old data, because
the entry had its own data and not a placeholder.

The invalidation also refetched the manifest on each action. The manifest
describes the app, and no data action changes it.

## Decision

### The client removes what an action made stale, and refetches what is on screen

After an action, the entries that are not on screen are removed, and the
entries that are on screen are refetched. A page that a person opens after
the action finds no entry, shows its placeholder as pending ([[0186]]), and
then the fresh response. No data from before the action reaches the screen.

The set is every entry that shows data: the views, the zones, and the
lookups. The manifest is not in the set.

A refresh that names zones removes and refetches those zones only, as before.

A redirect drops the data as well, before the navigation. The action ran, so
the data changed, and the destination must show it. When the destination is
a new key it is fetched fresh, and when it is the page under a dialog, which
stays on screen with the same key, it is refetched. Before this decision a
redirect refetched nothing, and a list under a drawer kept its old rows.

### The client cannot know what an action changed

The set is total because the client sees an action name and a resource name,
and nothing about the data behind them. A create in one resource can change a
count on another page. A narrower rule would show stale data there.

## Consequences

- After an action, each page a person opens fetches again, one time. The
  cost is one request for each page visited after each action.
- The manifest is fetched one time for the life of the page, as its
  `staleTime` says.
- A future decision can narrow the set through the protocol: an action
  response that says which resources or views it changed, so that the client
  keeps the entries that the action did not touch. Only the server knows the
  answer, so the declaration must come from it. This is not decided here.
