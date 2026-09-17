# 0179. Widen the link component to carry what a control attaches

- Status: Accepted; widens the contract of [[0065]]
- Date: 2026-09-17

## Context

[[0065]] gives the renderer one router capability: a `Link` component from the
host. The renderer names the view; the host builds the address.

The component took a closed set of props: the view address, `children` and
`className`. The two last ones were there for one reason, written in the type:
the sidebar draws the link inside its menu button, which supplies both.

A control that draws a link in its own place gives that element more than a
class name. It attaches a ref, the handlers, the role and the data attributes
that make the control work. A menu item is the clearest case: the menu closes,
moves the focus and answers the keyboard through props on the item.

A host that keeps only the props it knows drops all of that. The result is an
anchor with the right address and no behaviour. A row menu of such links never
closes and cannot be driven from the keyboard, which is worse than the button
it replaced.

Visit targets must be links, because a visit has an address ([[0157]]). The
narrow contract stopped that everywhere except the plainest positions.

## Decision

`LinkComponent` takes the view address and the props of an anchor:

```ts
type LinkComponent = React.ComponentType<
  { resource; view; args?; mode?; search? } & Omit<React.ComponentPropsWithRef<'a'>, 'href'>
>
```

A host puts every prop it does not recognise on the anchor it draws. The five
address fields stay with the host, because they are not anchor attributes.

`href` is not in the contract. The host builds the address from the view, and
the renderer has none to give ([[0065]]). A contract that carried one would
offer a second address beside the one the host builds.

The renderer still builds no URL and reads no path. What widens is what the
host must pass on, not what the renderer knows.

## Consequences

- A visit renders as a link in every position, including one that attaches
  behaviour to the element.
- A host that forwards nothing draws a working address with a broken control.
  The type says what to forward; the host is responsible for doing it.
- The tests, the stories and the calendar supply the same contract, so what a
  story shows is what a host draws.
- A host with no router still returns a plain anchor.
