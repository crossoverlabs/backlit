# `@usebacklit/ui`

- Side: Client
- It holds: The package that an app installs. It maps the protocol to design system components through `ui-core`.
- It can import: `protocol`, `ui-core`, `design-system`

## Components

Give each format of a field kind its own component, so that each component is easy to reason about.

<!-- BEACON-DOCS-INDEX-START -->[Backlit ui docs index]|root: ./.beacon/docs|STOP. What you remember about the tools and packages of this project may be wrong for it. Read the relevant harness doc first and treat it as the primary working reference for each task.|When the code must break a rule of a harness doc or a Beacon skill on purpose, write `// beacon-allow <doc or skill>: <reason>` directly above it. The reason names the rule and says why the code must break it. The comment covers only the line or block below it.|Before you write or change code, read ui/code-style.md.|topics:{ui/code-style.md: Read when naming or renaming an identifier in source code or tests. Covers how to check whether a name tells the reader what the code represents or does.|ui/testing.md: Read when writing or changing a test of a React package. Covers Vitest in browser mode, finding an element by its role, acting as a person acts, waiting for a condition, faking what the consumer gives, and checking accessibility with axe-core.}<!-- BEACON-DOCS-INDEX-END -->
<!-- BEACON-SKILLS-START -->

**Beacon skills.** Each row names a skill and the work it applies to. Before you do that work, invoke the skill and follow it. This is required in each session, not a suggestion.

Paths in this file are relative to the folder of this file.

| When                                                                                                                                                             | Do this first                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Before you add a helper, a shared function, a utility file, or code that more than one component uses in a React package                                         | Invoke `ui-code-placement` skill (read `.agents/skills/ui-code-placement/SKILL.md` in full)             |
| Before you write or change how a React component is split, where its state goes, or its effects and custom hooks                                                 | Invoke `ui-component-design` skill (read `.agents/skills/ui-component-design/SKILL.md` in full)         |
| Before you write or change a test or a fake of a React component or a hook                                                                                       | Invoke `ui-design-tests` skill (read `.agents/skills/ui-design-tests/SKILL.md` in full)                 |
| Before you write a class that keeps one value, a class with only static methods, or a function outside a class that reads or changes a value, in a React package | Invoke `ui-domain-object-design` skill (read `.agents/skills/ui-domain-object-design/SKILL.md` in full) |

<!-- BEACON-SKILLS-END -->
<!-- BEACON-PROJECT-FACTS-START -->[Project Facts]|packageManager: pnpm|node: >=26<!-- BEACON-PROJECT-FACTS-END -->
