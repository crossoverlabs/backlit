# 0079. Compile extension CSS in the application

- Status: Accepted; file names changed by [[0180]] (2026-09-17)
- Date: 2026-07-29

## Context

Separately compiled Tailwind stylesheets can define the same utilities in incompatible orders. An extension stylesheet redefined `.hidden` after the renderer responsive variant and hid the sidebar.

## Decision

An application compiles one stylesheet from all packages that add classes to the page:

```css
@import "tailwindcss";
@import "@backlit/design-system/theme.css";

@source '../node_modules/@backlit/ui/dist/**/*.js';
@source '../node_modules/@backlit/calendar/dist/**/*.js';
```

An extension does not provide compiled CSS. Each extension adds one `@source` entry to the application stylesheet.

Separately compiled Tailwind utility files must not be combined. Their internal variant order is valid only within each file.

`@backlit/ui/style.css` remains available for an application without extensions. The earlier rule that an application needs no CSS build is withdrawn.

## Consequences

- One Tailwind build creates one ordered utility layer.
- Installed packages are scanned from built JavaScript. Workspace packages can be scanned from source.
- Applications with extensions must run Tailwind.
- A standalone client needs one combined CSS and JavaScript build and remains open work.
- The future can remove the renderer stylesheet if no consumer needs it.

## Amendment (2026-09-17)

[[0180]] deletes `@backlit/design-system`, so the file names in the example
above changed. The rule is unchanged: one Tailwind build for every package that
adds classes to the page, and an extension ships no compiled CSS.

An application now imports one file, which brings Tailwind, the theme and the
scan paths of the renderer and the design system:

```css
@import '@backlit/ui/styles.css';
```

An extension still adds one `@source` entry for its own built JavaScript.
