# 0038. Cross-references are direct bindings, and a cycle is broken by annotation

- Status: Accepted
- Date: 2026-07-22

## Context

A view links to another view; an action is named by the view that invokes it; a form points at
the action that saves it. The natural way to express these is to reference the other thing
directly, by its binding, so the reference is checked and carries the referent's identity. Two
such things can reference each other — a view in one resource links to a view in another, and
back — which forms a cycle across modules.

## Decision

Cross-references are direct bindings between the authored variables, type-safe by construction:
naming the wrong kind of thing is a type error, and no string address stands in for the reference.
A one-directional reference needs nothing more. A reference cycle across modules is the one case
that needs care: resolving each side's type drags in the other's while it is still being inferred,
the language cannot close the loop, and the bindings degrade to an untyped value — reported as an
implicit-any error under strict typechecking, and silently permissive without it. Either way the
reference cannot be left as written. The remedy is an explicit type annotation on each bound
reference in the cycle, which supplies its type up front and breaks the loop. The reference model
is not changed to avoid this; a cycle pays a small, local annotation and keeps full checking. This
was confirmed against the language rather than assumed.

## Consequences

- A reference is an ordinary binding, so a link or an action reference is as checked as any other
  value, and refactoring tools follow it.
- The common case — a one-way link, an action named once — costs nothing.
- A genuine cycle is broken by annotating the bindings in it, not by redesigning the reference;
  because the failure it prevents is a silent widening, the annotation is what preserves the
  safety, not merely a workaround.
- The bound references' types must therefore be writable by hand; a type too gnarly to annotate
  would make the escape hatch painful, so the authoring types stay simple enough to state.
- This is the discipline of [[0011]] applied across modules: where inference cannot close a loop,
  the author states the type.
