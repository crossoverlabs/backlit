# 0066. The shell is Backlit's, driven by the manifest

- Status: Accepted; frame gains the page header (2026-07-29); amends [[0041]] and [[0044]]
- Date: 2026-07-28

## Context

[[0041]] gave the shell to the consumer on the reasoning that "a consumer never meaningfully
tunes the router or the cache; they do care about the shell — the sidebar, where content sits,
what they slot into it". [[0044]] kept that half when it retracted the router half, and the
playground has carried a hand-written shell since.

That shell is three different things welded together, and only one of them is the host's.

The **frame** — a sidebar provider, an inset sidebar, a content inset, a header with a trigger —
is identical in every Backlit app. Nothing about it is a product decision.

The **manifest interpretation** is Backlit's own semantics living in host code. The playground
computes the primary area as the first key of `manifest.areas`, which is only correct because
the manifest preserves authoring order ([[0036]]). A host has to learn that rule from our
documentation and re-derive it, and every host derives it identically or is wrong.

The **brand and product content** — a wordmark, an avatar, footer links, a version string — is
genuinely the host's. But the manifest already carries the brand: `AppPreferences` has `title`
and `logo`, the SDK serialises them, the playground authors them, and no component in
`@backlit/ui` has ever read them. The contract anticipated a shell that draws the brand from the
server; the hand-written shell diverged from it and hard-coded a wordmark instead.

So the reasoning in [[0041]] holds for content that does not exist yet, was assumed for a frame
nobody varies, and is plainly wrong for interpretation that should never have left the package.

## Decision

**Backlit ships the shell.** The frame, the sidebar, the navigation and the brand row are
`@backlit/ui`'s, drawn from the manifest. A host mounts it and supplies a `Link` ([[0065]]) and
the address; it authors no chrome.

**Everything the shell displays comes from the server.** The wordmark and logo are
`preferences.title` and `preferences.logo`. The menu is the area's `navigation`. Which area to
show is a lookup against the manifest. There is one direction — the app declares, the shell
renders — and no second channel through which a host injects entries.

**Manifest interpretation moves into the package.** `useArea` answers with the primary area when
the address names no resource, so the authoring-order rule is stated once, in the code that owns
the manifest, rather than in every host.

## Consequences

- `AppPreferences` is read for the first time since it was defined. The brand a host authors in
  `defineApp` finally reaches the screen, which is what the contract always described.
- [[0041]]'s "the consumer owns the layout" is retracted. Its other consequence — that layout
  never becomes a Backlit slot vocabulary ([[0025]] taken to the shell) — **stands**, and is not
  weakened by this record. The shell takes no region props. Every host-authored fragment the old
  shell carried is either deferred or a placeholder for something Backlit will render itself: the
  account chip waits on the user joining the manifest, search waits on being a real capability,
  and the refresh button is a stand-in for the filter control that arrives with zone state
  ([[0022]]).
- [[0044]]'s clause giving the host "the shell as its own root route" is amended. The host still
  owns the router and still mounts the shell as a route component; what it no longer does is
  write it.
- Footer links and the area switcher are deliberately absent. The playground declares a
  `settings` area whose only doors were hard-coded in its shell, so that area becomes
  unreachable. This is accepted: an unreachable area is the evidence that will say what a
  switcher contract needs — labels, icons, ordering — and guessing those before anything
  demands them is what [[0064]] refuses.
- A host that wants chrome of its own still has the pieces. `BacklitNavigation` remains exported
  and composable, so assembling a bespoke frame is possible; it is simply no longer the path the
  package is designed around.

## What this does not say

This is not a return to a framework. [[0039]] is about delivery — Backlit ships methods a host
mounts, not a server or a build — and owning the shell's markup changes nothing about that. No
build tooling, no CLI, and no route discovery follow from this record.

Nor does it make the shell the only way in. The collection page, the navigation and the node
dispatcher stay independently exported; the shell composes them rather than absorbing them.

## Amendment (2026-07-29)

The frame draws the page's header. This record listed "a header with a trigger" among the parts that
never vary between apps, and left the page's own title to the page — where [[0051]] had put it, and
where it scrolled away with the content.

`BacklitPageHeader` is a slim bar in the content inset: the view's title, its line running on after
it, and the icon taken from the menu entry pointing at the same address. It is an element rather than
a block ([[0050]]) — authored structure reading server data, not something the protocol describes.

Three things follow, and each is why this belongs here rather than in the page:

- It holds still while the content scrolls, which is the whole reason for moving it.
- It has somewhere to put page-level controls when the action node exists. A page header inside the
  scrolling region would have had nowhere to hang them.
- The icon costs no authoring. The manifest already carries one per menu entry ([[0052]]), so a page
  is marked the way the navigation marks it and neither is written twice.

It takes the address rather than a title, which is [[0065]]'s rule holding: the frame knows which
page is showing and reads the view through the same request the page makes, so the title costs no
second fetch. A view naming neither a title nor a description draws no bar at all, and so does a
screen the application wrote itself.

[[0051]] is unaffected in substance — a view still carries its own header on the node. What changes
is only which component draws it.
