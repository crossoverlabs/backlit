# @usebacklit/oxlint-config

The rules of the old ESLint config, ported to oxlint, and the rules of each Backlit package. Each package passes its name to the `server` or the `client` preset in its `oxlint.config.ts`:

```ts
import { serverPreset } from '@usebacklit/oxlint-config/server'

export default serverPreset('sdk')
```

`docs/lint-rules.md` at the root of the repository describes the rules of each package.

## Tests

`node bin/test.ts` lints each folder in `fixtures/` with the config of one package. Each line that must give a finding ends with an `expect: <rule>` comment. A test fails when oxlint reports a finding that no comment expects, or misses one that a comment expects. oxfmt skips `fixtures/`, so the comments stay on their lines.

## Where the rules come from

- Native oxlint rules, for most rules.
- The `backlit/*` rules in `rules/`. oxlint loads them as a JS plugin through `backlit_plugin.js`.
- `@shadcn/lint`, for `ui` only.
- The original `@eslint-react` plugin, for the React rules that oxlint has no native port of, or whose native port reports differently. oxlint loads it as a JS plugin through `eslint_react_plugin.js`. The plugin needs the `eslint` package installed, but ESLint never runs.
  - `no-leaked-conditional-rendering` and `no-unused-props` need type information, and oxlint gives none to a JS plugin. `eslint_react_plugin.js` gives them type information from typescript-estree, which parses the file a second time.

## Rules of the old config that are not here

| Rule                                       | Decision                                                                           |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `no-undef-init`                            | Dropped. oxlint has no native port.                                                |
| `@typescript-eslint/naming-convention`     | Waiting. tsgolint adds it in oxc-project/tsgolint#1243. See `inbox.md` of the hub. |
| `@unicorn/no-for-loop`                     | Dropped. oxlint has no native port.                                                |
| `react-hooks/config`, `react-hooks/gating` | Dropped. They check the setup of the React Compiler, which no package uses.        |

## Native rules that report differently from the old rules

Each difference was checked, and each native rule is kept.

| Native rule                                | Difference                                                                                                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typescript/consistent-type-imports`       | Reports an import that only a `declare` field key uses, such as `declare readonly [FIELD_ROW]`. typescript-eslint 8.63 missed it. `tsc` accepts `import { type FIELD_ROW }`. |
| `unicorn/prefer-module`                    | Reports `__dirname`, `require` and other CommonJS names. The old config gave ESLint no Node globals, so the old rule did not report them.                                    |
| `unicorn/prefer-number-properties`         | Also reports `parseInt(value)` and `parseInt(value, 10)`, which unicorn 71.1.0 skips.                                                                                        |
| `typescript/no-unnecessary-type-assertion` | Reports some assertions that typescript-eslint 8.63 did not. `tsc` confirmed the three cases in the old `ui`.                                                                |
| `typescript/no-deprecated`                 | Reports `rollupOptions` in a Vite config, which is deprecated. Newer typescript-eslint reports it too.                                                                       |
| `no-unreachable`                           | Does not report a `catch` block after a `try` that only returns JSX. ESLint reports it.                                                                                      |

The React rules of `eslint-plugin-react` with the same purpose as an `@eslint-react` rule are native, such as `react/jsx-key` for `no-missing-key`, and `react/no-react-children` for the five `no-children-*` rules.
