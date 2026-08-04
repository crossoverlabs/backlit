# 0092. An action answers with one outcome, and notices ride along

- Status: Accepted; settles the question [[0090]] parked; decision stands, vocabulary superseded by the glossary (outcome → success response, notice → notification)
- Date: 2026-08-03

## Context

[[0090]] shipped the refusal path and left success as a bare `{ ok: true }`, recording that
the response API "has to be finalised before an action can do anything a person sees". A form
that submitted successfully did nothing at all: no notice, no navigation, no reload.

The first question is whether this vocabulary is the action's alone, and there is a test that
answers it rather than a guess. **Every other producer answers with a node tree, and a tree is
already a vocabulary** — a view that wants to say something puts a callout in it, a zone that
wants to say something re-produces its content saying it. An action is the only thing in
Backlit that produces no tree, so it is the only one that needs a channel. The same test says
when to stop: if a proposed member could have been said in content, it does not belong here.

The industry converged on this shape long ago and independently — Rails' `flash` with
`redirect_to`, Django's messages framework, react-admin's `redirect: 'list' | 'edit' | false`,
Filament's notifications. The mature ones all carry a **third** verb: HTMX ships `HX-Redirect`
beside `HX-Refresh`, and react-admin's `redirect: false` only works because the list refetches
underneath. That third verb is the one a record screen needs — approve, archive, recalculate,
cancel do not navigate anywhere, and without it the screen shows a toast over stale data.

## Decision

**A handler returns one response object, and the three are separate types.** `ctx.redirect()`
returns a `RedirectResponse`, `ctx.refresh()` a `RefreshResponse`, and `ctx.notify()` the
`ActionResponse` both extend. `notify()` lives on the base, so it chains off any of them.

```ts
return ctx.redirect('customers', 'show', customer.id).notify('Customer created.')
return ctx.refresh('basket').notify({ text: 'Recalculated.', tone: 'success' })
return ctx.notify('Draft saved.')
```

**"Redirect wins" is not a rule, because it cannot be expressed.** A handler returns one
response, so a redirect and a refresh can never both be asked for, and no host can resolve the
pair differently from another. This is the structural version of a precedence question, which
is the better version.

**A handler that returns anything else says only that it worked.** A record, a count, nothing
at all — `attempt()` answers `{ ok: true }`, so an action written for an MCP tool needs no
knowledge of any of this.

**Notices are carried beside the outcome, not inside it**, because a notice makes sense
whichever outcome it travels with, and because a refusal will want to carry one day without
also carrying somewhere to go ([[0090]] left that additive on purpose).

**The queue lives above the tree that raises it.** `BacklitProvider` holds it, so a notice
raised by a form that then redirects is read on the page it lands on. This is Rails' flash
problem, and it is easier here: the navigation is the client's, so the notice never has to
survive a round trip.

**A redirect names identity and the record when there is one** ([[0004]]). The id is carried
today and honoured when a view can be addressed with a record — the piece `orders.detail` is
already waiting on. Nothing is invented in the meantime: the playground's host drops it rather
than minting a param no resolver can read.

**A refresh names zones by id alone**, and none means the whole page. A zone id is unique
within its view and a page shows one view, so the id is enough — which matters because an
action has no way to learn which view the person is looking at. It refreshes through exactly
the machinery a zone control already uses ([[0021]], [[0023]]).

**The renderer takes a `navigate`, and it is required.** [[0065]] gave it a `Link` rather than
a router because "a link that did not navigate the application's router would be worse than no
link at all"; the same reasoning applies when nothing was clicked, and the same conclusion —
the application supplies it and builds the URL. It is required for the reason the link is:
there is no sensible guess, and no real application goes without, since a create that cannot
land on what it created is not a finished screen.

## Consequences

- **The vocabulary is closed and each member is something the renderer already does.** That is
  the guard against the failure mode this shape invites: drift into a command stream — set
  this state, open that modal, run this handler — which is a scripting language on the wire.
- **`@backlit/design-system` gains a toast.** There was no surface for a notice; it is written
  over Base UI's toast primitive in the coss idiom, and the tone is the closed set everything
  presentational-by-meaning already names ([[0053]]) rather than a new severity scale.
- **A form block now reads the request cache as it renders**, because the refresh half runs
  through it. Anything mounting a form needs a `QueryClientProvider` above it, which every
  real application has and two test harnesses did not.
- **The handler's return value is no longer only the MCP caller's.** `execute()` still hands
  it back untouched; `attempt()` reads it, and a response object means something to it. A
  handler returning a record and a handler returning a redirect are both legal.
- **`ctx.redirect('customers', 'show', id)` compiles against a view that does not exist.**
  Nothing checks that the named resource and view are real — the type gate [[0083]] built runs
  over field names, and this is the second place a name goes unchecked.

## What this does not settle

**Addressing a view by record.** The redirect carries an id and the client has nowhere to put
it: the URL scheme is `$resource/$view` and `ViewContext` cannot be told which record it is
for. This is now the second record pointing at that gap, and it is the next thing the detail
screen needs.

**Whether a refusal may notify.** The shape allows it — notices sit beside the outcome rather
than inside it — but only a success carries them today, since pathless issues already reach
the form's head.

**Anything an action might want to say that is not one of these three.** A file to download is
the obvious candidate and is deliberately absent; it would be a fourth member, additive, and
worth adding only when a real screen asks.
