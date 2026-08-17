# 0136. State the surface a request renders into

- Status: Accepted
- Date: 2026-08-17

## Context

A view can open over the current page instead of in place of it
([[0137]]). The same action then serves two surfaces, and the correct
answer differs: a create action on its own page redirects to the new
record's detail, while the same action in a dialog must not navigate
away — the person is in the middle of the page under it.

Two client-side shapes were considered and one was rejected:

- **The client always closes the dialog and ignores the response.** No
  server involvement. Rejected: it bakes a policy into the client that
  the server cannot override. An action that genuinely must redirect —
  approve a post, then land on the page that shows the new status —
  has its redirect swallowed.
- **The client tells the server, and the server answers.** The client
  states the surface; the handler decides what a success means there.

## Decision

Every request made from inside a dialog carries the surface as a
header: `X-Backlit-Mode: modal` or `X-Backlit-Mode: drawer`. A request
without the header renders into a page, so the page path sends
nothing and stays byte-identical to before.

The kernel reads the header off the transport request when it creates
the context, so every adapter supplies it without code of its own.
Views, zones, and actions all see it as `ctx.mode`, one of `page`,
`modal`, or `drawer` ([[0138]] gives the type one home).

The header is information. The response stays the command:

- A handler answers for the surface — `ctx.mode === 'page'` redirects,
  a dialog gets a plain success — but nothing forces it to.
- The client's rules are mechanical and complete: a success or a
  refresh inside a dialog closes it and refetches everything under it;
  a redirect navigates, whatever the surface. Nothing is swallowed on
  the client, so a handler that keeps redirecting keeps working.

## Consequences

- One action serves both surfaces with one branch in its handler, and
  serves callers that are not forms — an MCP tool, an agent — without
  any branch at all.
- A handler that ignores `ctx.mode` loses nothing but polish: its
  redirect passes through the dialog and lands on the target page.
- The dialog close cannot know which parts of the page its work
  changed, so the refetch under it is total. A narrower refetch needs
  more information from the opener; the intent headers reserved by
  [[0139]] are that information, added when the cost shows.
- The surface rides the same seam a zone request already uses — a
  header on an unchanged address — so the URL stays equal to the
  page's canonical state.
