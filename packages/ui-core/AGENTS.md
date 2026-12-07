# `@usebacklit/ui-core`

- Side: Client
- It holds: Headless: fetching, state and actions over the protocol
- It can import: `protocol`

## Testing

Framework: Vitest, in a browser. Read `docs/testing/vitest.md` at the root of the repository.

- Level: unit
- Surface: each hook and each provider
- Consumer: a developer who builds a custom frontend
- What the consumer can see: the return values, and the calls to the providers that the app gives
- Types: each export of the public API has type tests. They prove what it accepts, what it returns, and what it refuses. Use `expectTypeOf` from `vitest` for a type that must hold, and `@ts-expect-error` with its reason for a call that must fail. A criterion about types is done only when `pnpm typecheck` passes with these tests. The test run does not check types.
