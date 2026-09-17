# Backlit site messaging

This file defines the site-wide message, visitor paths, page jobs, claim ownership,
actions, and voice constraints. Page briefs can inherit from this file.

## Site job

The website must help a developer understand that Backlit is one UI system with
two adoption paths:

1. Add an admin panel to an existing AdonisJS or NestJS application.
2. Create a standalone internal app that connects to existing data sources.

The homepage positions Backlit as `The operating system for your back office`.
The developer builds internal apps and admin panels on an existing tech stack and
adds ready-made modules for common back-office capabilities.

The website must show enough product proof for the developer to select a path and start.

## Audiences

### Primary audience: admin panel developer

This visitor:

- Uses AdonisJS or NestJS.
- Has an existing backend application.
- Needs an admin or operational UI.
- Wants to reuse existing services, authentication, authorization, and data access.
- Does not want to build and maintain another frontend application.

The desired belief shift is:

> I can add a serious admin UI to the application I already have. Backlit gives
> me a shorter path without taking control of my application.

The next action is to select the AdonisJS or NestJS installation path.

### Secondary audience: internal app developer

This visitor:

- Needs operational software for a team.
- Can use several databases, APIs, and files.
- Is considering an external internal-tools platform or a custom application.
- Wants to keep the tool in a normal codebase and run it on controlled infrastructure.

The desired belief shift is:

> I can get the speed of an internal-tools system without moving the tool into an
> external platform that owns its runtime and development model.

The next action is to create a standalone Backlit application or inspect a demo.

## Shared product explanation

Backlit is developer software for admin panels and internal apps. Developers define
pages and actions in code. Backlit carries those definitions through a protocol
and renders them with the Backlit Web client.

The same SDK, protocol, and Web client support embedded admin panels and standalone
internal apps. Ready-made modules add common back-office capabilities such as
support, feedback, newsletters, and feature flags.

The TypeScript SDK works with major JavaScript runtimes, including Node.js, Bun, and
Cloudflare Workers. AdonisJS and NestJS are first-class framework paths. Hono is the
default standalone scaffold, not an SDK boundary.

## Message hierarchy

### Category

The operating system for the back office: internal apps and admin panels built
on an existing tech stack, extended with ready-made modules.

The operating-system claim is the approved homepage hero (author decision,
2026-08-25). Product pages must still explain the composition mechanism and must
not present Backlit as an external runtime.

### Primary launch argument

Add an operational UI to an existing AdonisJS or NestJS application. Reuse the
application capabilities that already exist and avoid a separate frontend application.

### Secondary launch argument

Create a standalone internal app in a normal codebase. Connect it to the data sources
that the team already uses. Keep control of the code and production infrastructure.

### Shared product properties

- Definitions live in code.
- The customer owns the code.
- The customer controls production infrastructure.
- The product works with existing coding agents.
- Developers can add custom React extensions or replace a complete page with React.
- Web is available at launch.
- Mobile and MCP are planned next surfaces.

## Visitor paths

### Admin panel path

```text
Home
  -> Admin Panels
     -> AdonisJS or NestJS
        -> Demo or documentation
           -> Add Backlit to the application
```

### Internal app path

```text
Home
  -> Internal Apps
     -> Connectors or demo
        -> Architecture or pricing
           -> Create a Backlit application
```

### Technical evaluation path

```text
Home or referral
  -> Architecture
     -> Demo and code
        -> Documentation
           -> Select an installation path
```

## Page jobs and claim ownership

| Page | Visitor starts with | Page job | Canonical claim |
| --- | --- | --- | --- |
| Home | What is Backlit? | Explain the product, show proof, and route the visitor to the correct path. | Backlit is the operating system for the back office: one UI system for embedded admin panels and standalone internal apps, extended with ready-made modules. |
| Admin Panels | My application needs an admin. | Show why Backlit is a better fit than another frontend application. | Reuse the existing backend and its application capabilities. |
| AdonisJS | I use AdonisJS. | Show the deep AdonisJS path and give the visitor a concrete start action. | Backlit is deeply integrated with AdonisJS and its package ecosystem. |
| NestJS | I use NestJS. | Show the NestJS-specific path without copying the AdonisJS argument. | Backlit provides a first-class operational UI path for NestJS applications. |
| Internal Apps | We need operational software. | Make the case for a standalone code-first app instead of an external platform. | Keep the app in a normal codebase and on controlled infrastructure. |
| Ecosystem | What can work with Backlit? | Organize host integrations, data connectors, and packages that provide Backlit pages and actions. | Backlit connects to software at three different levels. |
| Architecture | How does this work? | Explain the shared model, runtime support, two deployment paths, protocol, clients, and control boundaries. | The Backlit SDK works across major JavaScript runtimes and supports embedded and standalone applications. |
| Demos | Show me. | Prove useful outcomes and let the visitor inspect the code behind them. | Backlit can build serious operational software without hiding the implementation. |
| Pricing | What does production use cost? | Explain free local development and help the visitor select a production license. | Both plans license one application; feature depth determines the plan. |
| Docs | How do I use it? | Teach installation and product mechanics. | Technical detail belongs in the documentation. |
| Manifesto | What does Backlit believe? | State the long-term product worldview after the product pages establish the facts. | Software should be able to describe its own operational interface. |

## Ecosystem model

The Ecosystem page must separate three integration types:

1. **Host integrations:** AdonisJS and NestJS.
2. **Data connectors:** Databases, APIs, spreadsheets, and other sources.
3. **Modules:** Software packages that provide ready-made Backlit pages and actions
   for the domain that they own. First-party launch modules include support,
   feedback, newsletters, and feature flags.

Do not present these three types as one generic logo wall.

## Proof strategy

The website should prefer visible product evidence:

- A working application.
- The Backlit definitions that produce it.
- The existing service or data source that the definition uses.
- A clear embedded or standalone application structure.
- Node.js, Bun, and Cloudflare Workers as supported runtime targets.
- An AdonisJS example and a NestJS example.
- A standalone internal tool that uses more than one data source.
- A custom React extension or page override beside standard Backlit pages.

Each demo must prove one important claim. The site must not present a planned demo as
available proof.

## Site actions

### Primary actions

- Add Backlit to an AdonisJS application.
- Add Backlit to a NestJS application.
- Create a standalone Backlit application.

### Supporting actions

- Open a live demo.
- Inspect the demo code.
- Read the architecture.
- Read the documentation.
- Purchase a production license.

Action labels must state what happens next. Do not use `Get started` as the default
label when a specific action is available.

## Pricing message

Developers can create and develop a Backlit application locally for free. A production
deployment requires a license.

Both paid plans cover one production application. The plans differ by feature depth.
The advanced plan includes organizational and security features such as SSO, RBAC, and
audit logs.

## Vocabulary

Use these terms consistently:

- Admin panel
- Internal app
- Back office
- Operational UI
- Embedded application
- Standalone application
- Host integration
- Data connector
- Module
- Backlit definition
- Backlit protocol
- Backlit Web
- Production license

Do not use these statements as site-wide messages:

- `Build internal tools without building another app.`
- `Your app is already the platform.`

They can appear only where the embedded admin panel context makes them true.

Do not present Mobile or MCP as available at launch. Use clear roadmap language such as
`coming next` only when the surrounding page needs that direction.

## Voice constraints

- Never use eyebrow text on any page or section. Start with the headline or the
  primary content.
- Use direct technical language.
- State a strong judgment when the product mechanism supports it.
- Do not replace mechanisms with words such as `powerful`, `seamless`, or `flexible`.
- Do not attack external platforms. Explain their useful role before the lock-in
  argument.
- Do not describe adjacent frontend libraries as direct product peers.
- Keep calls to action literal and low-risk.
- Preserve the founder's conviction without manufacturing jokes or urgency.

## Visual iteration rule

Page briefs, arguments, copy maps, and provisional heroes are working contracts. Visual
implementation can expose a weak order, missing proof, repeated claim, or copy that
does not fit its component.

When this happens, explain the problem and propose the smallest structural change
before changing an approved visitor path, page argument, section order, claim owner,
proof strategy, or primary action.

## Open decisions

- Final plan names and complete pricing feature boundaries.
- Final list of launch connectors.
- Final launch demo inventory.
- Exact public wording for the Mobile and MCP direction.
- The amount of framework-specific technical proof required on the AdonisJS and NestJS
  pages.
