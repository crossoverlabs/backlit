# `@usebacklit/type-tests`

The type tests of declaration merging. It is a private app, not a package, and it is not published.

- It imports `@usebacklit/sdk`, `@usebacklit/ui-core` and `@usebacklit/ui` from their build output, as an app does.
- It merges a kind (`rating`), a role (`print`), a variant (`dot`), a tone (`brand`), a number format (`rank`) and a block (`note`) into `@usebacklit/protocol`, in `src/protocol.ts`. A merge holds for each file of the program, so the app is one program, like a real app.
- It merges the fields of `User` and a value of `Context` into `@usebacklit/sdk`, in `src/context.ts`, as an app and its middleware do.
- It registers what each merge needs, as an app does: the builder and the remappers of `rating` and the remappers of `print` in `src/sdk.ts`, and the components in `src/components.tsx`.
- The tests in `tests/` check the result with `expectTypeOf` from `vitest` and `@ts-expect-error` with its reason. Vitest does not run them. `pnpm typecheck` checks them, and `turbo` builds the packages first.
- `pnpm typecheck` also copies `src/components/shell/default_shell.tsx` from `@usebacklit/ui` into a temporary folder inside `apps/type-tests` and checks it with `tsc --noEmit`, proving an app can copy the file with no change.
- Do not merge into `@usebacklit/protocol` in a test of a package. A merge changes the types of each file of the program of that package.
