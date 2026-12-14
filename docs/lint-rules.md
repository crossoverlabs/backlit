# Lint rules

`packages/oxlint-config` holds the rules of the old ESLint config, ported to native oxlint rules. Its README lists the rules with no native port, and the rules whose native port gives different results. Each package passes its name to its `server` or `client` preset, for example `serverPreset('sdk')`. The preset then adds the rules below for that package. `packages/oxlint-config/packages.js` holds them, and `packages/oxlint-config/rules/` holds each `backlit/*` rule.

## `backlit/protocol-json-only`

- Applies to: `packages/protocol/src/**`
- Reports:
  - a function type or a constructor type (`TSFunctionType`, `TSConstructorType`)
  - a method in an interface or a type (`TSMethodSignature`)
  - `symbol` and `bigint` (`TSSymbolKeyword`, `TSBigIntKeyword`)
  - a reference to `Date`, `Map`, `Set`, `WeakMap`, `WeakSet`, `RegExp`, `Promise` or `Error` (`TSTypeReference`)
  - the explicit type `undefined`, such as `label: string | undefined`. An optional field, such as `label?: string`, is allowed.
- Message: "`protocol` describes JSON. `<name>` cannot go over the wire. Use a JSON value, for example a string for a date."

## `backlit/design-system-slot`

- Applies to: `packages/design-system/src/components/**`
- Reports: an exported component whose returned root JSX element has no `data-slot` attribute
- Message: "Each part of a `design-system` component writes `data-slot`, so a theme can target it."

## `backlit/catch-rethrows`

- Applies to: `packages/*/src/**`
- Reports: a `catch` block that does not end with a `throw` on its last path. For example, `if (error instanceof E_X) { ... }` with no `throw error` after it.
- Message: "A `catch` handles only the errors that it expects. Throw each other error again."

## `no-restricted-imports` (built-in)

- Applies to: each package, with its own list
- Reports: an import of a package that `docs/packages.md` does not allow. Type imports count.

| Package         | Banned imports                                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `protocol`      | Each import, except a relative file (`./`, `../`) and `@poppinss/types` (`group: ["**", "!./**", "!../**", "!@poppinss/types"]`)                                                                                                                  |
| `foundation`    | `@usebacklit/sdk`, `@usebacklit/design-system`, `@usebacklit/ui-core`, `@usebacklit/ui`, and their subpaths                                                                                                                                       |
| `sdk`           | `@usebacklit/design-system`, `@usebacklit/ui-core`, `@usebacklit/ui`, and their subpaths                                                                                                                                                          |
| `design-system` | `@usebacklit/*`                                                                                                                                                                                                                                   |
| `ui-core`       | `@usebacklit/foundation`, `@usebacklit/sdk`, `@usebacklit/design-system`, `@usebacklit/ui`, and their subpaths. The router libraries `react-router`, `react-router-dom`, `@tanstack/react-router`, `next/router`, `next/navigation` and `wouter`. |
| `ui`            | `@usebacklit/foundation`, `@usebacklit/sdk`, and their subpaths                                                                                                                                                                                   |

- Message: "`<package>` can import only <the allowed packages>. See `docs/packages.md`."

## `backlit/protocol-types-only`

- Applies to: `packages/protocol/src/**`
- Reports:
  - a variable, a function or a class declaration
  - an `enum`, because TypeScript turns an `enum` into runtime code
  - an `import` or an `export … from` that is not `import type` or `export type`
- Allows: `interface`, `type`, `import type`, `export type`
- Message: "`protocol` holds only types. Move runtime code to the package that uses it."

## `backlit/types-in-types-folder`

- Applies to: `packages/sdk/src/**`, except `packages/sdk/src/types/**`
- Reports: an `interface` or a `type` declaration, exported or not
- Message: "`src/types/` is the one place that holds the types of `sdk`. Move this type to `src/types/<block>.ts`, or to `src/types/common.ts` when more than one block uses it."

## `backlit/throw-typed-errors`

- Applies to: `packages/*/src/**`
- Reports:
  - `throw new Error(...)` and `throw Error(...)`
  - a `throw` of a literal: a string, a number or a template string
- Message: "Throw a typed error. Do not throw a string or a plain `Error`."

## `backlit/no-markup`

- Applies to: `packages/ui-core/src/**`
- Reports:
  - a lowercase JSX element, such as `<div>` or `<span>`
  - a `className` or a `style` prop on any JSX element
- Allows: components, context providers and fragments
- Message: "`ui-core` renders no HTML element and has no styles. Rendering belongs to `ui`."

## `backlit/no-callback-in-render`

- Applies to: `packages/ui/src/**`
- Reports: a call to a callback, a function whose name is `on` and a capital letter, such as `onDefect(…)` or `props.onChange(…)`, in the body of a component. A call inside a nested function, such as an event handler or the function of `useEffect`, is not reported.
- Message: "Do not call `<name>` while the component renders. Call it in an event handler or in an effect. See the `component-design` skill."

## `backlit/no-helper-functions`

- Applies to: `packages/ui/src/**`
- Reports: a function at the top level of a module that is not a component (a capital letter first), a hook (`use…`) or a factory (`create…`, `make…`), exported or not.
- Message: "Only a component, a hook (`use…`) or a factory (`create…`, `make…`) can be a top-level function. Put this step in the component that uses it, or in a domain object. See the `component-design` skill."

## `react/no-multi-comp` (built-in)

- Applies to: `packages/ui/src/**`
- Reports: a second component in a file. Each component has its own file, as the `component-design` skill gives.

## `@shadcn/lint` (external plugin)

- Applies to: `packages/ui/src/**`
- Rules, as shadcn ships them:
  - `shadcn/no-restyle` with `allow: ["layout", "spacing"]`: reports any other class passed to a `design-system` component
  - `shadcn/no-inline-styles`: reports `style` on all JSX elements
  - `shadcn/no-raw-colors`: reports palette colours, such as `bg-zinc-100`
  - `shadcn/no-arbitrary-values`: reports arbitrary values, such as `p-[13px]`
- Not covered: a plain element with typography or a theme colour, such as `<div className="text-sm font-bold bg-primary">`. This case stays in review.

## `no-restricted-globals` (built-in)

- Applies to: `packages/ui-core/src/**`
- Reports: `window`, `document`, `location`, `history`, `fetch`
- Message: "`ui-core` gets the router, the `Link` component, the fetch client, notifications and translations through providers. Do not use `<name>` directly."

## `typescript/no-explicit-any` (built-in)

- Applies to: `packages/**`
- Reports: each use of `any`

## `typescript/no-non-null-assertion` (built-in)

- Applies to: `packages/**`
- Reports: each non-null assertion `!`

## `no-empty` (built-in)

- Applies to: `packages/**`
- Option: `allowEmptyCatch: false`, the default
- Reports: an empty block, an empty `catch` included

## `backlit/disable-reason`

- Applies to: `packages/**`
- Reports: an `oxlint-disable…` or `eslint-disable…` comment with no reason after `--`, for example `// oxlint-disable-next-line no-empty` alone
- Message: "Give the reason for this exception after `--`."
- Example: `// oxlint-disable-next-line no-empty -- the reason`. oxlint reads the rule names before `--`, so the rule stays turned off.

## `backlit/no-top-level-functions`

- Applies to: `packages/foundation/src/**` and `packages/sdk/src/**`
- Reports: a function at the top level of a module: a `function` declaration, or a `const` that holds an arrow function or a function expression, exported or not
- Allows:
  - an exported function whose name starts with `create` or `make` followed by a capital letter, such as `createTable`
  - in `packages/sdk/src/<block>/`, an exported function whose name is the name of the block folder in camelCase, such as `table` in `src/table/` or `recordList` in `src/record_list/`
- Message: "Write this as a method of a class. Only a factory can be a top-level function: `create…`, `make…`, or the builder of a block, named after its folder."

## `backlit/no-utility-modules`

- Applies to: `packages/foundation/src/**` and `packages/sdk/src/**`
- Reports: a file whose name is `utils`, `util`, `helpers` or `helper`, or a file inside a folder with one of those names
- Message: "Put this code in the class that needs it, or in a domain object. See the `code-placement` skill."

## `typescript/no-extraneous-class` (built-in)

- Applies to: `packages/foundation/src/**` and `packages/sdk/src/**`
- Options: the defaults. `allowStaticOnly: false` reports a class with only static members.
- Also reports, by default: an empty class, and a class with only a constructor

## `vitest/no-focused-tests` (built-in)

- Applies to: `packages/{design-system,ui-core,ui}/tests/**`
- Reports: a `.only` left in a test

## `no-restricted-imports` in tests (built-in)

- Applies to: `packages/*/tests/**`
- Reports: `sinon`, `jest-mock`, `@jest/globals`, `@testing-library/react`, `@testing-library/user-event`
- Message: "Use the tools that the `testing.md` of the package names, in `.beacon/docs/`."

## `no-restricted-globals` in tests (built-in)

- Applies to: `packages/*/tests/**`
- Reports: `setTimeout`
- Message: "Wait for a condition, not for time."

## `backlit/test-file-top-level`

- Applies to: `packages/*/tests/**/*.spec.ts`, `packages/*/tests/**/*.test.ts` and `packages/*/tests/**/*.test.tsx`. Files in `tests/helpers/` and `tests/setup.ts` are not test files, so the rule skips them.
- Allows at the top level:
  - `import` declarations
  - a statement whose call chain starts with `test` or `describe`, such as `test(…)`, `test.group(…)`, `test.each(rows)(…)`, or `test(…).with(rows).run(…)` and `.throws(…)` in Japa
- Reports: each other top-level statement, such as a `const`, a `function` or a `class`
- Message: "A test file has only imports and tests at its top level. Import shared setup from `tests/helpers/`, or move the setup into the body of the test."

## `backlit/no-dom-queries`

- Applies to: `packages/{design-system,ui-core,ui}/tests/**`
- Reports:
  - a call to `querySelector`, `querySelectorAll`, `getElementById` or `getElementsBy…`
  - a read of `container` or `baseElement` from an object, such as `screen.container` or `const { container } = await render(…)`
- Message: "Query with a locator, such as `getByRole`. Testing Library: 'Avoid using `container` to query for elements!'"

## `unicorn/filename-case` (built-in)

- Applies to: `packages/**`
- Option: `case: "snakeCase"`
- Reports: a file name that is not snake_case
