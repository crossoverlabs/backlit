# 0076. Extension parity is checked on identity, not on capability

- Status: Accepted
- Date: 2026-07-29

## Context

An extension is installed twice ([[0074]]) — once in `defineApp`, once in `BacklitApp` — and nothing
connects the two. Four things go wrong, and they are not variations of one thing:

1. **Installed on the server, not on the client.** `calendar` nodes arrive, miss the block registry
   and hit the fallback ([[0031]]): a blank region and one warning naming a kind the reader has
   never heard of.
2. **Installed on the client, not on the server.** `fields.calendarDate` is not a function. This
   fails loudly, but on the first request for a view of that resource, pointing at the resource file
   rather than at the missing install.
3. **Installed on both, but the extension's own client half never registered a renderer for
   something its server half declares.** The value prints as plain text, or the region is blank.
4. **Version skew** — the server on a release that added a kind, the client pinned behind it. Same
   symptom as 3, with a different cause.

None of this can be caught while the code is written. The server bundle and the client bundle are
separate TypeScript programs; even with the augmentations reaching both, nothing forces the client
program to *instantiate* anything, and the registries are `Partial` by design ([[0020]]) so the
types can say a key is permitted but never that it is required.

## Decision

**Identity is checked once at boot, from the manifest.** The server knows which extensions it
installed, so it says so in the payload the client boots from ([[0036]]), which it can answer
without loading a single resource:

```ts
export type ManifestExtension = { name: string; version?: string }
```

The client diffs that against what it installed, in `useManifest` rather than in the shell, so it
runs on every boot path including a host that draws its own frame. It warns once per name, in both
directions, and once more when both sides name a version and the two strings differ. The reverse
direction is the valuable one: it turns case 2 from a five-hundred an hour later into a message
before the first view is drawn.

Version comparison is string inequality and nothing more. Both values are reported and the reader
judges; no semver rule is encoded, because a rule encoded wrong is worse than the two strings side
by side.

**Capability is not checked, because neither side can describe it.** The server has no list of the
kinds it can emit: there is no server-side block registry — a block builder is a plain exported
function `App` never sees — and `interface Blocks` is erased. Nothing could go in the manifest that
was not restated by hand, and a restated list drifts from the thing it describes, which is the same
reason [[0074]] refused one.

The client cannot fill the gap from its side either. It knows which kinds it can draw and which kind
arrived, but not which extension *should* have supplied the one it is missing: an extension
registers components by kind and never claims a kind it failed to register. Any sentence naming a
likely culprit would be a guess printed as a diagnosis, and a guess in a warning sends the reader to
the wrong file.

**So the fallbacks say exactly what they said before: this kind has no renderer.** What is missing is
stated; who was supposed to provide it is left to the reader, who has the boot warnings further up
the console and knows what they installed. Cases 3 and 4 are diagnosed by a person from two true
statements, rather than by a heuristic that is right most of the time.

**Nothing gates.** Every check warns. A missing extension leaves one region blank with a message
naming the fix; it does not take down an admin whose other twelve views are fine ([[0014]],
[[0031]]). The one hard failure is case 2, and it fails on the server at emit where [[0019]] already
throws with full context.

## Consequences

- **No list is maintained by hand anywhere.** The manifest carries what the extension already
  returns. The registries carry what the client already registered. Nothing restates either.
- **Rendering is unchanged, and so are the fallbacks.** This record adds one comparison at boot and
  touches nothing in the render path; every degradation is the one [[0031]] already specified.
- **The check lives in `useManifest`, not in the shell.** The shell is Backlit's ([[0066]]) but it is
  not the only way in — a host may draw its own frame — and every one of those paths reads the
  manifest.
- **It warns during render, so it is guarded by a record of what it has already said.** That is the
  same shape the registry fallbacks use, for the same reason.

## What this does not settle

**A strict mode.** The boot check is the natural place for a host that would rather fail than
degrade, and nothing here forecloses it. It is not the default and not built, because the first
thing an extension author does is run with half of it installed.

**Whether an extension should describe itself further.** If something later has a reason to know what
an extension provides — a devtool, a registry — that list would make capability checkable. It would
also be a list someone maintains, so it needs a consumer worth the cost, and there is not one yet.
