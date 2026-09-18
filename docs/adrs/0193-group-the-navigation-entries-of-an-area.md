# 0193. Group the navigation entries of an area

- Status: Accepted; amends [[0037]]
- Date: 2026-09-18

## Context

The navigation of an area is a flat list of entries ([[0037]]). An app that wants to
divide its pages has one tool: a second area ([[0185]]). An area is a large unit. The
shell changes the full sidebar, and the brand menu lists it.

The newsletter demo put its four settings pages in a `settings` area. The main area
then had three entries, and the app looked empty. The settings are not a separate part
of the app. They are some pages that belong together.

The design system has a sidebar group with a label. The contract cannot name one.

## Decision

An item of the navigation of an area is an entry or a group.

```ts
type NavigationGroup = { label: string; items: NavigationEntry[] }
type NavigationItem = NavigationEntry | NavigationGroup
```

- An item with `items` is a group, and an item with `resource` is an entry. An entry
  has no new key, so a current app does not change.
- A group has a label and no icon. A shell draws the label as text.
- A group cannot contain a group. One level is what the sidebar of the design system
  draws.
- The entries that are outside a group draw as one group with no label, at their
  position in the list. An author can put entries before a group, after it, and
  between two groups.
- An entry of a group must point at a resource of its area, as each entry does. The
  SDK checks it at `defineApp`, and the resource name is restricted by type.
- The address of an area is its first entry, also when the entry is in a group.

A `group` key on each entry was rejected. The order of the groups then comes from the
order of the entries, and a label with a typing error makes a second group.

**Area or group.** An area is for a part of the app that has its own sidebar, for
example an admin and a customer portal. A group is for pages of one area that belong
together.

## Consequences

- `NavigationItem` and `NavigationGroup` enter the contract and the SDK.
  `ManifestArea.navigation` is a list of items.
- A shell that reads `navigation` must handle a group. `@backlit/ui` changes the list
  into runs of entries and draws one sidebar group for each run.
- The newsletter demo has one area. Its settings pages are a group of the main area.
