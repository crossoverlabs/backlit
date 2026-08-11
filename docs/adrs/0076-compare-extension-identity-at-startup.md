# 0076. Compare extension identity at startup

- Status: Accepted
- Date: 2026-07-29

## Context

Server and client extension entries install separately. One side can be missing, or their versions can differ. TypeScript cannot compare the two builds or require all partial registry keys.

## Decision

The manifest lists server extensions:

```ts
export type ManifestExtension = { name: string; version?: string };
```

At startup, `useManifest` compares this list with installed client extensions. It writes one warning for each name that exists on only one side. It also warns when both sides define different version strings.

Version comparison uses string inequality. It does not apply semantic-version rules.

Do not compare capabilities. The server has no runtime list of all produced kinds. The client cannot know which extension should provide a missing renderer.

Registry fallbacks continue to report only that a kind has no renderer. All parity checks warn and do not stop rendering.

## Consequences

- No manual capability list is required.
- Custom shells receive the same check because it runs in `useManifest`.
- A set prevents repeated render-time warnings.
- Strict startup mode and richer extension metadata remain open.
