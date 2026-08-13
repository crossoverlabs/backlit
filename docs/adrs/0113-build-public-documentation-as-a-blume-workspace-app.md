# 0113. Build public documentation as a Blume workspace app

- Status: Accepted
- Date: 2026-08-13

## Context

Backlit needs public documentation before its first release. Reference material is the
first requirement. Guides can follow after the reference is complete.

The documentation must stay with the SDK and protocol code. It must use the same
workspace commands and quality checks as the other packages. A separate repository
would make changes to code and reference material harder to coordinate.

## Decision

The public documentation is the private `@backlit/docs` workspace app in `apps/docs`.
It uses Blume to build the site from MDX source files.

The app follows the repository toolchain:

- Its TypeScript configuration extends `@backlit/tsconfig/client`.
- Its ESLint configuration extends `@backlit/eslint-config/server` and adds Astro
  rules.
- Its Prettier configuration extends `@adonisjs/prettier-config` and adds Astro
  support.
- Its `typecheck`, `lint`, `format`, and `build` scripts run through the workspace.

Reference pages come before guides. One reference page describes one SDK concept and
contains its supported combinations.

## Consequences

- SDK and documentation changes can be checked in one workspace.
- The root Turbo tasks check the documentation app.
- Blume owns the documentation shell, navigation, search, and static site output.
- The documentation app can add custom Astro components when MDX alone is not
  sufficient.
- Guides remain separate future work.
