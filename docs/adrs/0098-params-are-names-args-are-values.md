# 0098. Params are names, args are values

- Status: Accepted; renames the value side of [[0094]]'s vocabulary
- Date: 2026-08-05

## Context

[[0094]] settled the declaration and the positional tail with one word for both: a view
declares `params: ['id']` and its nodes carry `params: ['1']`. Names on one side, values
on the other, one key. A node saying `params: ['1']` promises names it does not hold,
and every sentence about the system has to qualify which params it means — the declared
ones or the carried ones.

The candidate fix that renames the declaration (`paramNames`) reads wrong at the one
place authors touch it: `view('detail', { params: ['id'] })` says exactly what it means
— these are the params this view accepts. The declaration is not the side that needs a
new word.

## Decision

**Params are the declaration, and only that.** Named and ordered, on the definition,
never holding values. Authoring is unchanged: `view('detail', { params: ['id'] }, …)`.

**Args are one invocation's values for them.** The distinction programming already has —
a declaration has parameters, a call has arguments — is the one the protocol needed.
Nodes emit `args`, the address triple is `{ resource, view, args }`, the derived key is
`resource/view/…args`, and contexts carry `ctx.args` in declared order. Every arg is
still an opaque string the resolver or handler interprets.

**`paramValues` stays as the bridge.** The args keyed by their declared params, typed
from the declaration — what a resolver or handler reads. Its name already says both
halves.

**A link target carries `argsKeys`.** A relation renders once per record, so its target
cannot hold args — it holds the record keys that derive them, one per declared param,
in declared order. A third thing that was also spelled `params`, now named for what it
produces.

## Consequences

- [[0094]]'s decisions stand untouched — the declaration, the positional tail, arity
  judged before anything runs, relations filling their target's params. Only the value
  side's word moved. Its prose says params where this record says args; records are
  history and are never rewritten ([[0096]]).
- Every wire consumer renames in lockstep: the contract, the SDK, the web renderer, the
  calendar extension, and the playground host.
- `E_MISSING_PARAMS` keeps its name: what is missing is a declared param's value, and
  the declared params are what the message can name.
