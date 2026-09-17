# Backlit documentation

## Reference examples

Store each example in `examples/<reference>/<example>/`.

Use these rules:

- Put one resource in each TypeScript file.
- Name each file after the resource passed to `defineResource`.
- Export the primary resource as the default export.
- Use named exports for referenced resources and views.
- Keep each example deterministic. Do not use a network, a database, the current
  time, or random values.
- Add `// [!code highlight]` to each file. Use
  `// [!code highlight:N]` to highlight the next `N` lines.
- Keep highlight ranges correct after a code change. `ExamplesCollection` rejects
  a file that has no highlight marker.
- Use the docs Prettier configuration. It uses a 60-character print width for
  files under `examples/`.
- Do not write protocol output in MDX. `BacklitExample` runs the primary resource
  and derives the protocol output.

The `path` property of `BacklitExample` identifies the example directory. The
`view` property identifies the resource view to render. Use the optional `args`
property to supply string values for a parameterized view.

See [ADR 0114](../../docs/adrs/0114-generate-reference-output-from-runnable-examples.md)
and [ADR 0116](../../docs/adrs/0116-organize-reference-examples-by-resource-files.md).
