# 0104. Retain and discard ride answers, and the host chooses the store

- Status: Accepted; adds riders to [[0100]]'s vocabulary and an accessor to [[0101]]'s contract
- Date: 2026-08-06

## Context

Auth needs values that leave with one response and come back on a later request: the
session credential a login mints, and flow state — an OAuth `state` and PKCE
verifier, the return-to address that survives a login detour. The first instinct was
`clientSecrets`: hand them to the renderer, which stores them and knows to send them
back. It fell to three questions with no good answers. There is no vocabulary to
tell a renderer to store anything; every renderer on every platform would need
secret-handling code; and anything a page's JavaScript can read, an XSS can.

The question underneath was *who retains*. Not the server's resolver, not the
renderer — the transport's user agent. HTTP already has the instruction for that.

## Decision

**Retain and discard are riders on any answer, addressed to the user agent.**
`retain({ name: value }, { ttl? })` and `discard(...names)` ride any member of the
vocabulary the way notices do ([[0092]]). They are riders and not context methods
because resolvers answer but never hold a request ([[0101]]): the login action
retains a session without ever seeing HTTP. The values are opaque strings; what a
credential means — a DB-backed token, a signed blob — is its extension's business.

**The server is client-blind.** The web codec maps retain to `Set-Cookie` and reads
replayed values back, and that is the entire wire form: every HTTP client keeps a
jar — the browser's, `NSHTTPCookieStorage`, an OkHttp `CookieJar` — so nothing
anywhere branches on client type, and the renderer never learns a value was
retained. `httpOnly` makes that a guarantee rather than a convention. A client
transport's obligation is one line: honor cookie semantics, persistently — the
client-side mirror of [[0101]]'s adapter conformance.

**The host chooses the store through a session seam on `HttpRequest`.** A sixth
accessor joins the contract: `session()`, a read/write pair the host implements —
over signed cookies, or over the session store it already runs, with only an id in
the cookie. The codec calls `write` to realize riders on the way out and prunes
expired entries; middleware call `read` directly, which is how the auth guard finds
the login token and the callback finds its `state`. Whichever backing, the store
must return exactly what was retained or nothing.

**The web mapping is `httpOnly`, `Secure`, `SameSite=Lax` — and Lax is
load-bearing.** The OAuth callback arrives as a cross-site top-level GET, the one
hop `Strict` refuses to carry cookies across; and Lax refuses them on cross-site
POSTs, which together with [[0101]]'s fixed verbs is the CSRF answer: every
mutating request is a POST.

**Two usage patterns, one primitive.** A session credential is retained by login
and discarded by logout. Flow state is retained at a flow's start and discarded by
its final answer: `socialAuth` retains `state` and answers an external redirect;
the callback compares the replayed `state` to the query, exchanges the code, and
answers `retain(session) + discard(state)` — the discard is replay protection, not
housekeeping. The patterns are documentation; the API is one pair.

## Consequences

- The renderer ships zero credential code, on every platform, forever. An
  extension that retains a new value needs no renderer release — the jar replays
  what it is told, uniformly.
- A native client's transport layer configures a jar once and is indistinguishable
  from a browser to the server; that indistinguishability is the design.
- MCP does not use the primitive: its clients hold authorization-server-issued
  bearer tokens per the MCP spec. A transport with no client storage answering a
  retain — STDIO — reports through the defect channel ([[0017]]) rather than
  silently dropping.
- The auth extension's whole storage need is covered: login, logout, OAuth round
  trip and return-to all ride the same pair.

## What this does not settle

**Path-scoped replay.** Cookies can scope by path; the primitive does not expose
it. Nothing needs it, and it is per-transport trivia until something does.

**Native OAuth's jar split.** On native, OAuth runs through the system browser,
whose jar is not the app transport's — the callback's session lands in the wrong
jar. The known shape is a deep-link handoff back into the app; it is post-launch
work and this record names it rather than absorbing it.

**The words.** `session` for the seam, `retain` and `discard` for the riders are
this record's working vocabulary; the glossary settles the words before the auth
scope starts, per the roadmap's rule.
