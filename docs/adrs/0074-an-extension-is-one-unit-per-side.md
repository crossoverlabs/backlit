# 0074. An extension is one unit installed on each side

- Status: Accepted
- Date: 2026-07-29

## Context

[[0018]] opened the field union for a host and named the thesis it was serving: "the extensions
thesis needs a host to add a field kind end to end". Every seam that thesis needs now exists.
`Fields`, `Blocks` and `Widgets` are augmentable registries ([[0018]], [[0058]]). `FieldsFactory`
and `WidgetsFactory` are macroable, so a builder method can be added from outside.
`registerRemapper` sets a coercion for any kind, host-added included ([[0019]]). The renderer
resolves primitives and blocks from partial maps layered over the built-ins ([[0020]]), and every
registry degrades through its own fallback ([[0031]]). A third-party block builder can already be
written against the public `TO_NODE`/`RESOLVE`/`RESOLVE_FOR` symbols and `toNodes`/`toZoneNode`.

What does not exist is the noun. Adding a calendar today means doing six unrelated things in six
places — augment two interfaces, macro a factory, register a coercion, pass a primitive map, pass a
block map — in an order nobody states, with nothing checking the set is whole. The capability is
there and the package is not, so an extension cannot be handed to someone as a thing they install.

## Decision

**An extension is one thing per side, installed under one key.** The consumer writes one import on
the server and one on the client, and never touches a registry by hand.

```ts
defineApp({ extensions: [calendar], areas: { … } })   // server
<BacklitApp extensions={[calendar]} … />              // client
```

**The server half is a function the app runs, not a description of what to install.** It does the
work itself and returns how it identifies itself, which is the one thing the app needs back:

```ts
export type BacklitExtension = () => ManifestExtension
```

```ts
declare module '@backlit/sdk' {
  interface FieldsFactory {
    calendarDate<Name extends string>(name: Name): CalendarDateFieldBuilder<Name>
  }
}

export default function calendar(): ManifestExtension {
  FieldsFactory.macro('calendarDate', (name) => new CalendarDateFieldBuilder(name))
  registerRemapper('calendarDate', coerceCalendarDate)
  return { name: 'calendar', version: '1.0.0' }
}
```

This is the part that took two wrong turns before it settled, and the reason is worth keeping. A
factory is a class, and a class only widens by merging an interface into it — which cannot be
inferred and has to be written out. So the augmentation is unavoidable, and once it exists,
`macro` is already checked against it: `K extends keyof InstanceType<T>` refuses a name the
interface does not declare, and the value must match the signature declared for it. A declarative
`fields: { calendarDate: … }` record would restate those same names as string keys and check
nothing, so an extension that forgot its augmentation, or implemented it differently from what it
declared, would compile and fail at a consumer's call site. Calling `macro` directly is not a
lower-level escape hatch here; it is the only form in which the two halves are linked.

**The client half stays declarative, and the asymmetry has a cause.** What an extension extends on
the client is a mapped object type keyed off `Field['kind']` and `Blocks` ([[0020]]), so the
contract augmentation widens it on its own and a plain object is checked against it with no
ceremony:

```ts
export type BacklitClientExtension = {
  name: string
  version?: string
  primitives?: FieldPrimitiveRegistry
  blocks?: BlockRegistry
  icons?: IconRegistry
}
```

A function would add a step to execute and nothing to check. The two sides differ because a class
and a mapped type widen differently, not because one of them was designed later.

**The merge order is built-ins, then extensions in the order given, then the application's own
maps.** An extension outranks a built-in; the application outranks everything. This is the same
layering `useRemapper` already has over `registerRemapper` ([[0019]]) — the more local statement
wins — and it means installing an extension never takes an override away from the app that
installed it.

**The app owns an `ExtensionManager`, and installation refuses nothing.** The manager is the app's,
not the process's, so the set an app reports is the set it was handed and two apps in one process
each report their own. It keys what has run by the function itself, so the same extension listed
twice runs once; a second app installing the same extension does run it again, which is harmless
because everything an extension does — defining a method, setting a conversion — lands on the same
value the second time.

Nothing is refused. An extension may take a builder name another extension used, set a conversion
another extension set, or call itself what another extension calls itself — in each case the last
to run is the one that stands, and the clash is reported rather than prevented.

Overriding is not malformation. [[0029]] throws for a tree that cannot be rendered, and this is the
opposite: a second, later statement about the same thing. Every registry in Backlit has been
last-wins from the start — `registerRemapper` under `useRemapper` ([[0019]]), the renderer's partial
maps over the built-ins ([[0020]]) — and an extension is one more voice in that order rather than a
claim of ownership. Refusing collisions would also make installing two extensions a question of
whether their authors happened to pick the same word, which is not a property either of them can
check.

**Extensions install in the `App` constructor, and that is early enough because resources are
lazy.** [[0035]] holds every resource behind an import that does not run until a request asks for
one of its views, so `defineApp` is guaranteed to have installed `fields.calendarDate` before any
resource module can call it. The ordering is not a convention to remember; it follows from where
resources load.

**A block builder is a named export, not a factory method.** Fields and widgets go through
`fields`/`widgets` because something looks them up by kind — `Resource.pick`, `coerceField`, the
primitive registry — so the kind has to reach a shared object. Nothing looks a block builder up by
name: the author imports it and composes it, exactly as they do `table()` and `section()`. There is
no blocks umbrella to add to, and inventing one to hold host blocks would force `blocks.table()` on
every existing call site to buy symmetry nobody consumes.

## Consequences

- **A kind added by an extension is a kind, with nothing second-class about it.** `Block` is an
  indexed access resolved lazily against the merged interface, so a calendar flows into
  `Producer<Block>`, `ZoneBuilder<CalendarNode>`, `BlockRegistry` and `Remapper` on its own. A
  calendar can be a zone's content and refresh independently the day it is written, because nothing
  in the composition machinery enumerates kinds.
- **The extension's two halves are two entry points, not one module.** Server code cannot be pulled
  into a client build or the reverse, so the runtime halves stay separate. The `declare module`
  augmentations are the one part that must reach both, so they live in a type-only module both
  entries import.
- **The consumer's surface is two imports and two array entries.** Everything else — the macro, the
  coercion, the three registries — is the extension's own business, stated once inside it.
- **`ExtensionManager` is small on purpose and is where growth goes.** Today it runs a function,
  remembers it, and lists what ran. Anything an extension later needs handing to it — the app, a
  configuration object, a teardown — arrives as an argument to that call, in one place.
- **`Manifest` gains the installed extensions**, which is what [[0076]] diffs at boot.
- **Nothing about a built-in changes.** The built-in kinds are still the curated set [[0001]] asks
  for; an extension widens what a host can say without widening what Backlit ships or blesses.

## What this does not settle

**Actions, filters and anything with a request path.** An extension today contributes vocabulary —
kinds, builders, coercions, renderers — and nothing that needs a route. A calendar that writes back
needs the action layer `shaping.md` describes, and how an extension contributes one is a question
the action layer has to answer first.

**Publishing.** Every package is `private`, and the first extension is in-house, so the peer-
dependency discipline a published extension needs — one copy of the SDK, since `fields` is a
module-level singleton and augmentation is identity-scoped — is written down but not yet enforced by
anything.
