# 0090. A refusal is an answer, and issues are its whole vocabulary

- Status: Accepted; decision stands, vocabulary superseded by the glossary (refusal → failure, issue → error)
- Date: 2026-08-03

## Context

[[0083]] made the action the owner of validation and kept it the dumbest layer in Backlit —
"a function and a standard schema, with every other concern inside the callback" — because a
form is only one of its callers. `ActionDefinition.execute()` was written to that: it throws
`E_ACTION_VALIDATION_FAILED` with the schema's issues on `cause`, "so a host decides what a
failure becomes … issues mapped back onto a form". Nothing had yet decided what it becomes.

Submitting is where the question can no longer be deferred, and it arrives as three:

**What refuses.** The schema is not the only thing that can say no. An email already
registered, a card the issuer declined, a slot booked while the form sat open — none of these
is knowable when the schema is written, because each is a question about stored state at the
moment of submission. If only the schema can refuse, every one of them is either a 500 with
nothing to put beside a field, or it forces validation back into the form, which is exactly
what [[0083]] refused.

**Whether a refusal is an exception.** `execute()` throws, which suits a caller that reads a
throw naturally — an MCP tool, an agent. A form is not that caller: it has a field to hang
each message on, and a payload that was judged and rejected is not the same event as a
request that fell over.

**What the transport is allowed to mean.** The obvious move is to let HTTP carry the meaning
— 409 for a taken email, 402 for a declined card. It cannot: the same action is invoked by
an MCP tool and an agent, and neither has a status. A vocabulary only one caller can read is
not the action's vocabulary.

## Decision

**An issue is the whole vocabulary of a refusal**, and both refusals speak it:

```ts
type ActionIssue = { path?: string; message: string }
```

The schema's issues and the handler's arrive in one shape, so nothing downstream asks which
of the two said no. A path is the key the value travelled under — `email`,
`shipTo.postcode`, `lines.0.qty` — which is also the name the control holding it registered
with, so a renderer places a message without a map. A standard schema's segmented path is
flattened to that string at this seam, once, rather than in each host.

**An issue with no path is about the submission itself.** A refinement across two fields
names neither, and a declined card names nothing at all.

**A handler refuses through `ctx.fail()`**, which [[0083]]'s own context anticipated by
putting "whatever an invocation needs to … say back" on the context object. A string is
about the submission; a record maps paths to messages. It never returns.

**The refusal names itself with a code, and the code is where its meaning lives.**
`ctx.fail(…, { code: 'E_EMAIL_TAKEN' })`, falling back to `E_ACTION_FAILED`, and
`E_ACTION_VALIDATION_FAILED` when the schema refused. An author names the failure and never
reaches for a status, because the callers who have no statuses must read the same answer.

**`attempt()` reports; `execute()` throws.** One invocation, two seams. `attempt()` returns
`ActionResult` — `{ ok: true }` or `{ ok: false, code, issues }` — because a refusal is an
answer, the same way a missing view is a `null` and not a throw ([[0024]]'s client contract).
`execute()` is unchanged for the callers that want the exception. **Anything else thrown is
a fault and stays thrown**: a host owes a broken database a different response than a
rejected email address.

**Every refusal answers 422, and only refusals do.** The status carries one bit — an
envelope is inside — which leaves 400 meaning what it already means on that route: the
request could not be taken at all. So the client reads a status instead of sniffing a body.
A host that wants finer statuses maps them from the code, which is host policy and not
something an action author writes.

**The address is `POST /:resource/actions/:action`.** The action sits under a segment of its
own so it can never be read as a view id on the same resource's URL, and the method is what
separates a submission from a read ([[0023]] — the web host owns the URL scheme).

## Consequences

- **The half of validation a schema cannot do has a home**, and it is the handler, where the
  stored state already is. `E_EMAIL_TAKEN` is a real playground case rather than a sketch.
- **A refusal is drawable by anything.** An MCP tool reads the same code and messages a form
  does; neither is privileged, which is the property [[0083]] bought the separation for.
- **The path flattening is one-way and lives in the SDK.** A renderer never rebuilds a string
  from segments, so it cannot rebuild it differently from whoever produced it.
- **`ctx.fail`'s paths are strings, unchecked against the schema.** The type gate [[0083]]
  built runs at the form's field names, not here — the handler has the action's input type
  and could in principle be held to it, and a nested path would make that a real piece of
  type machinery. Not paid for yet.
- **A code is a free string.** Nothing enumerates the codes an app can produce, which is
  deliberate: a closed set would be Backlit deciding what an application's failures are.
- **Two methods now exist for one invocation.** `execute` and `attempt` are synonyms in
  English, and the pair only reads clearly because one throws and one reports. If a third
  seam ever wants a third spelling, this is the record that says why there were two.

## What this does not settle

**The response API for an action.** Success answers `{ ok: true }` and carries nothing, which
is enough for a form that only needs to know it went through, and is deliberately not a
design. What an action gets to say on the way out — a message to show, somewhere to navigate,
a zone to refresh, a file to download — is a vocabulary of its own, and `ActionContext` is
where [[0083]] already said it belongs. **It has to be finalised before an action can do
anything a person sees**, and inventing half of it here would be a shape to retire later.

**What a form does after a submission succeeds.** It currently does nothing: no redirect, no
reset, no notice. That is downstream of the response API above and waits on it.

**Whether a refused submission should preserve anything server-side.** The draft is the DOM's
([[0088]]) and survives because the page never navigated. A submission that does navigate on
success has no such guarantee, and nothing here says what it would carry.
