# 0056. A zone lives in an authored slot; a partial request walks the composition tree

- Status: Accepted
- Date: 2026-07-27

## Context

[[0021]] makes the zone the unit of independent refresh and [[0023]] requires the producer to evaluate one
zone's callback in isolation. Neither says where a zone may sit, nor what evaluating one in isolation
costs. [[0026]] asserted that no zone descends from another, as an axiom with no derivation, which is
the kind of rule that gets relitigated because nobody can reconstruct why it holds.

With slots as the structural fact ([[0055]]), both questions have the same answer, and the invariant
stops being an axiom.

## Decision

**A zone may appear in any authored slot, and never in a produced one.** Slotless nodes are terminal
and hold no zone because they hold no nodes at all.

The [[0026]] invariant follows rather than being declared: a zone's slot is produced, so nothing
authored sits in it, so no zone descends from a zone. And the reason is legible — an inner zone would
not exist until the outer one had fetched, so addressing it would cost the outer's query on every
request, and its id would be derived from the outer's rows instead of authored ([[0021]]).

**A partial request walks the composition tree, not the produced tree.** These are distinct: the
composition tree is the authored structure — containers, blocks and zone declarations, known without
fetching — while the produced tree is that structure with every zone's data in it, which only a
whole-view request builds. The walk carries the request state, the id of the zone being resolved, and
whether it is already under a host. Descending it:

- every zone it meets **registers its id**, including ones it will skip, so a duplicate id throws
  ([[0029]]) on a partial request and not only on a whole-view one;
- the target zone produces; every other zone is skipped before its callback is touched;
- a container descends, and on a partial emits nothing — it bubbles what the descent found, so the
  response is the bare zone node with no chrome around it, because the layout is already on screen;
- a slotless block is neither converted nor descended into. Nothing is built and then discarded.

**Composition runs on every request, partial included.** Whatever the view's own resolver does is
therefore paid on every partial refresh of every zone on the page. The rule that follows is one for
authors: *if it queries, it belongs in a zone*. A zone with no state of its own reloads exactly when
the view reloads, so wrapping content in one changes no semantics and buys skippability.

This is guidance, not an enforced property, and deliberately so: composition must be allowed to fetch.
A board whose columns are pipeline stages read from the database cannot declare its zones without a
query, and those zones are legitimate — their ids come from stable record identities, and the walk
reaches them because the *view's* composition produced them, not another zone's callback.

## Consequences

- Depth costs nothing. A zone four containers deep is reached by the same walk as one at the top, and
  moving a zone between containers never changes what addresses it — [[0021]]'s "identity, not
  position", now true of the traversal as well as the URL.
- The cost of a partial request is exactly composition plus one callback, and it is the author who
  controls the first term.
- An unstable zone id — derived from a timestamp, an index, or a row — is the one misuse this cannot
  catch: the walk cannot tell a stable authored id from an unstable one. It stays the author's
  contract ([[0021]]), guarded only by a charset check.
- Registering skipped ids costs one set insertion per zone and turns a duplicate from an error that
  appears on some requests into one that appears on all of them.
- A container that renders the same zone in two places would resolve one cache entry and stay
  consistent, but two zones sharing an id in one view is an authoring error and throws ([[0029]]).
- The producer's API is deliberately left open by this record. Whether the pair is `resolve` and
  `resolveZone` on the view alone with the walk internal, or an operation each container implements
  and delegates, is settled after building both — the trade being a uniform recursive shape against
  keeping traversal in one place where a third-party container cannot break partial refresh.
