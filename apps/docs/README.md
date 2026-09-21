# Backlit documentation

The public docs are the `@backlit/docs` workspace app. Use Node.js 25 or later
and the pnpm version specified in the root package file.

## Run the docs

Run these commands from the repository root:

```sh
pnpm install
pnpm --filter @backlit/sdk... build
pnpm --filter @backlit/docs dev
```

The dev command prints the local URL. For a production build, run:

```sh
pnpm --filter @backlit/docs... build
```

Static files are written to `apps/docs/dist`. Blume also creates the search
index, Markdown routes, and LLM files. Its default font provider needs network
access on the first build. If the provider is unavailable, it uses fallback fonts.

## Checks

```sh
pnpm --filter @backlit/docs typecheck
pnpm --filter @backlit/docs lint
pnpm --filter @backlit/docs test
```

The type check covers TypeScript examples and the MDX site. The tests check:

- Generated API declarations match all public SDK exports.
- Every page is in the menu, and every internal page link resolves.
- Every example directory is used by a page.
- Every referenced example executes and returns the expected status.
- Successful view examples return a view node.
- Every displayed file has a valid highlight marker.
- Custom remappers cannot change another example's output.
- Documented app, middleware, lookup, action, zone, agent, and search flows work.

The root Turbo `test`, `typecheck`, and `build` tasks include this app. Build
SDK dependencies before you run package checks directly.

## API reference

The three pages under `docs/reference/api` are generated from the SDK's built
public declarations. They include all exports from `@backlit/sdk`,
`@backlit/sdk/types`, and `@backlit/sdk/symbols`, including overloads and public
class members. Do not edit or format these generated pages by hand.

After an SDK API change, update the related reference text and examples. Then run:

```sh
pnpm --filter @backlit/sdk... build
pnpm --filter @backlit/docs docs:generate
pnpm --filter @backlit/docs typecheck
pnpm --filter @backlit/docs test
```

The build fails if the generated declarations are stale. Generated signatures
provide API coverage; they do not replace the usage pages. See [Coverage](COVERAGE.md).

## Reference examples

Store each example in `examples/<reference>/<example>/`.

- Put each resource in its own TypeScript file. Name it after `defineResource`.
- Export exactly one primary resource as a default export in each directory.
- Use named exports for other resources and views. Supporting app, middleware,
  and extension modules can use their own files.
- Keep examples deterministic. Do not use a network, a database, the current
  time, or random values.
- Add `// [!code highlight]` to every file. Use `// [!code highlight:N]` to
  highlight the next `N` lines. Check ranges after formatting.
- Use the docs Prettier configuration. Examples use a 60-character print width.
- Do not copy protocol output into MDX. The example runner produces it from the SDK.

`BacklitExample` takes `path` and either `view` or `action`. For an action, also
pass `payload`. Use `args` for ordered string address arguments. The default
expected status is `200`. Set `expectedStatus` for intentional errors and redirects.

Each example runs in a separate Node.js process. Global remapper and macro
registrations cannot affect other examples. A missing resource, invalid target,
wrong response status, SDK data defect, or execution failure fails the build. The site shows
source and protocol tabs. It does not include an interactive client preview.

See [ADR 0114](../../docs/adrs/0114-generate-reference-output-from-runnable-examples.md)
and [ADR 0116](../../docs/adrs/0116-organize-reference-examples-by-resource-files.md).
