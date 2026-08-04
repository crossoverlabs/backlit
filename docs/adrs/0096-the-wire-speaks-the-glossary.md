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

**An action's answer uses the plain words.** The failing branch is a failure:
`{ ok: false, code, errors }`, each error a message with an optional path. The
succeeding branch is a success response: notifications, and at most one of redirect or
refresh. `ActionIssue` becomes `ActionError`; what was "the outcome" is simply what the
success response carries. A handler receives the validated payload — what survived the
schema — and "submission" and "input" leave the signatures.

**A node carries a name, not an id.** `ViewNode.id` and `ZoneNode.id` become `name`,
matching the resource's own key and the rule that record identity travels only as
params ([[0094]]).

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
