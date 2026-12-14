# `@usebacklit/storybook`

A Storybook of `@usebacklit/ui`, with the axe check of each story. It is a private app, not a package, and it is not published. No package depends on it.

- Its stories import `@usebacklit/ui` from its build output, and load `@usebacklit/ui/styles.css`, as an app does. Each story renders inside `BacklitProvider`.
- The field nodes are plain objects typed with `@usebacklit/protocol`, in `src/fields.ts`. The stories do not use `sdk`.
- One story file for each field kind, in `stories/`. Each file has a story for each role and variant, for each format of a number, for each tone of each component that shows a tone, for each open state, and for each state of an input.
- A story of an open state opens it in its `play` function as a person does, and waits until it is visible. axe runs after the `play` function.
- `parameters.a11y.test` is `'error'`, so each axe violation is a failing story test.
- `pnpm storybook` starts Storybook. The Accessibility panel gives the axe violations of the open story. The theme toolbar switches the light mode and the dark mode.
- `pnpm a11y`, in this folder or at the root, runs each story in the light mode and in the dark mode (the Vitest projects `storybook-light` and `storybook-dark`), and prints each violation with its story, its rule and its element. It always exits with code 0. It does not run in CI.
- The factory never fixes an axe violation. A person decides each fix.
