# 0096. The wire speaks the glossary

- Status: Accepted; renames wire vocabulary settled by `docs/glossary.md`
- Date: 2026-08-04

## Context

The glossary retired coined vocabulary in favour of plain words — refusal, issue,
outcome, notice became failure, error, success response, notification — and settled
that authored things have names while "id" belongs to data. The wire still speaks the
old words. A protocol whose keys contradict its own glossary makes every consumer
translate in their head.

## Decision

**An action's answer uses the plain words, and its kinds sit at one level.** The wire
union is `ActionResponse`: a bare response, a redirect response, or a refresh response
— `kind` discriminating them, notifications riding on each — and a failure,
`{ ok: false, code, errors }`, each error a message with an optional path. `ActionIssue`
becomes `ActionError`; `ActionResult` and "the outcome" dissolve into the flat union. A
handler receives the validated payload — what survived the schema — and "submission"
and "input" leave the signatures.

**A node carries a name, not an id — and an addressable node carries its whole
address.** `ViewNode.id` and `ZoneNode.id` become `name`, matching the rule that record
identity travels only as params ([[0094]]). The view joins the zone in carrying
`resource`, `name` and `params` in full: the two addressable nodes are symmetric at the
protocol level, and a payload describes itself wherever it lands.

**A node's own identity sits flat; a reference nests under `target`.** The zone and
the view carry their addresses as their own flat properties — what they are. A form,
a redirect and a relation point at something else, so each nests its destination under
one word: the form's action, the redirect's view, the relation's link. One shape for
"where this leads", everywhere.

**One name per shape across packages.** `NavigationItem` and `NavigationEntry` were one
shape with two names; `NavigationEntry` survives on both sides.

**Error codes and messages say the settled words.** "view id" and "zone id" become
name; "column" becomes field; `E_ROW_ID_REQUIRED`'s replacement is `E_MISSING_PARAMS`
([[0094]]).

## Consequences

- [[0090]], [[0091]] and [[0092]]'s decisions stand untouched — a failure is still an
  answer, an error still lands where its path points, a success response still carries
  at most one of redirect or refresh. Only the words moved, and their status lines say
  so.
- Every wire consumer renames in lockstep; the contract, SDK, web renderer, and hosts
  cannot migrate independently. `docs/migration.md` orders the sweep.
- ADR titles keep their old words; records are history and are never rewritten.
