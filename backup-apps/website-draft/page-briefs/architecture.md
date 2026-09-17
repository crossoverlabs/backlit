# Architecture page brief

**Status:** Approved by the author on 2026-08-24. No page argument, copy map, hero, or
final copy is approved.

## Reason for the page

The Architecture page must give a technical visitor a correct mental model of Backlit.
It must show where Backlit runs, what the application owns, what Backlit owns, and how
the embedded and standalone paths use the same Backlit model.

The page succeeds when the visitor can explain Backlit without calling it an external
internal-tools platform, a generated CRUD frontend, or only a React admin library.

## Primary visitor

A backend developer or technical lead who is evaluating Backlit after seeing the Home,
Admin Panels, Internal Tools, AdonisJS, or NestJS page.

The visitor understands backend applications and TypeScript. The visitor does not need
protocol-level documentation on this page.

## Arrival context

The visitor can arrive with one of these questions:

- How can Backlit render a working UI without another frontend application?
- What runs inside my application?
- What changes when I create a standalone internal tool?
- Does Backlit require Node.js or one backend framework?
- Does Backlit own my data, authentication, routing, or business logic?
- Is the protocol an abstraction that will limit the application?
- What frontend control do I give up, and how can I take it back?
- How can packages contribute pages and actions?
- Is the operating-system model a metaphor or a real composition mechanism?
- What is available on Web, Mobile, and MCP?

## Starting beliefs

The visitor can start with one or more beliefs:

- Backlit is another hosted internal-tools platform.
- Backlit generates and leaves behind a React frontend.
- Backlit infers CRUD screens from a database.
- Backlit requires a new data, authentication, or permission model.
- Embedded admin panels and standalone internal tools are separate products.
- A protocol-driven UI removes all control from the developer.

## Ending beliefs

After the page, the visitor should understand:

- Developers define pages and actions in server-side application code.
- Backlit represents these definitions through its protocol.
- Backlit Web renders the protocol as the launch UI.
- Application code owns data access, business behavior, authentication, and
  authorization.
- The host owns HTTP routes, URLs, deployment, and infrastructure.
- An embedded admin panel and a standalone internal tool use the same SDK, protocol,
  and Web client.
- The TypeScript SDK works with major JavaScript runtimes, including Node.js, Bun, and
  Cloudflare Workers.
- AdonisJS and NestJS integrations and the Hono scaffold are first-class launch paths,
  not architecture limits.
- The two paths differ in how the application starts and which existing capabilities
  it reuses.
- Backlit does not infer every screen from a database schema. The developer or a
  package defines the pages and actions explicitly.
- The standard model deliberately abstracts routine frontend implementation. A
  developer can take back control with React extensions or a complete page override.
- Application code and installed software can contribute pages and actions that Backlit
  composes into one operational application.
- Mobile and MCP are planned next surfaces, not launch capabilities.

## Primary action

Inspect a working Backlit application and its source code.

This action is the best next step after an architecture explanation because it lets the
visitor verify the model instead of accepting a diagram as proof.

The final label depends on the launch demo structure. A candidate action is `Inspect a
demo and its code`.

## Secondary actions

- Read the technical documentation.
- Add Backlit to an AdonisJS application.
- Add Backlit to a NestJS application.
- Create a standalone Backlit application.

The page should present the three start actions only after it explains the two adoption
paths.

## Product explanation

Backlit has four public architectural parts:

1. **Application code:** Data access, authentication, authorization, services, and
   business actions.
2. **Backlit SDK:** Code that defines resources, views, fields, blocks, actions, and
   navigation.
3. **Backlit protocol:** The data boundary between application code and a renderer.
4. **Backlit Web:** The launch client that renders the protocol and sends user actions
   back to the application.

A host integration connects these parts to the application's HTTP routes, URLs,
authentication, and deployment model. The TypeScript SDK can run on Node.js, Bun, and
Cloudflare Workers.

## Two adoption paths

### Embedded admin panel

Backlit can run with an existing JavaScript or TypeScript backend. Backlit definitions
can call the application's existing services, models, authentication, authorization,
and data access. AdonisJS and NestJS have first-class launch integrations.

### Standalone internal tool

Backlit can start as a separate application. The default launch scaffold uses Hono,
Drizzle, and Better Auth. It can use first-party connectors for databases, APIs, and
files.

Both paths use the same Backlit model and Web client.

## UI composition

Application code and installed software can each contribute Backlit definitions. These
contributions can include navigation, views, fields, actions, and workflows for the
domain that the software owns.

Backlit composes these contributions into one operational application. The SDK and
protocol make this a product mechanism, not only a marketing metaphor.

The operating-system model is useful at this point:

- Backlit provides the UI environment.
- Software brings operational applications into that environment.
- The Backlit protocol is the contract between software and Backlit clients.

The public page must not say that Backlit is literally an operating system. That claim
can make Backlit sound like the external runtime that it does not require.

This section introduces a new product paradigm. It does not answer a common visitor
question. The page must first earn attention through the mechanism, tradeoff, and
escape hatch. It can then show what becomes possible when software can bring its own
UI.

## Central message

Backlit changes where an operational UI is described. The application and its packages
define the pages and actions and own their behavior. Backlit provides the UI vocabulary,
protocol, and renderer.

This division removes routine frontend implementation without moving the application's
behavior into an external platform.

It also lets software bring the UI for the domain that it already understands.

## Differentiation

### From external internal-tools platforms

Backlit does not require a separate external runtime or development platform. The
customer owns the code and controls production infrastructure.

### From a bespoke or generated frontend

Backlit does not create another full frontend implementation that the team must own and
maintain. The team defines the operational UI through Backlit primitives.

### From frontend admin libraries

The main authoring model is not a separate React application connected through a data
provider. The application produces Backlit definitions and behavior through
the server-side SDK.

### From automatic CRUD generators

Backlit does not assume that each database table needs the same CRUD screen. A
developer or package explicitly defines the correct views, fields, actions, and
workflows for its domain.

## Supporting claims and proof

| Claim | Required proof | Status |
| --- | --- | --- |
| Application code defines the pages and actions. | A short definition example next to the rendered result. | Current proof exists; launch example required. |
| Application code owns action behavior. | A Backlit action that calls an existing application service. | Launch example required. |
| Backlit uses a protocol boundary. | A simple definition-to-protocol-to-Web diagram. | Current technical proof exists. |
| The host owns routes and deployment. | A small embedded project tree or request-flow diagram. | Current technical proof exists. |
| Embedded and standalone apps use the same model. | Two project trees that converge on the SDK, protocol, and Web client. | Launch visual required. |
| The SDK works across major JavaScript runtimes. | A clear runtime support marker for Node.js, Bun, and Cloudflare Workers. | Launch claim approved; product proof required. |
| Packages can contribute pages and actions. | One real package contribution shown in an application. | Launch proof required before naming the package. |
| Backlit composes package and application contributions into one operational application. | A contribution diagram that becomes one navigation and view structure. | Launch visual and one real contributor required. |
| Backlit is not generated CRUD. | One domain workflow with explicit actions and layout intent. | Demo proof required. |
| Web is available; Mobile and MCP come next. | A clear surface-status marker, not a simulated product screenshot. | Launch wording required. |

## Main objections

### Is this another platform that owns my application?

Answer with the ownership boundary: the codebase, data sources, application behavior,
and production infrastructure remain under customer control.

### Do I need to rebuild my backend as an API for Backlit?

For the embedded path, no. Backlit definitions can use existing application services
and data access directly. A host integration exposes the required Backlit routes.

### Does Backlit require Node.js, AdonisJS, NestJS, or Hono?

No. The TypeScript SDK works with major JavaScript runtimes, including Node.js, Bun,
and Cloudflare Workers. AdonisJS and NestJS provide first-class integration paths. Hono
is the default standalone scaffold.

### Does Backlit only generate CRUD from a schema?

No. A developer or package defines pages and action behavior explicitly. Connectors
provide access to data sources; they do not define the complete operational UI.

### What happens when a standard Backlit primitive is not enough?

Developers can add custom React components and extensions. They can also replace a
complete protocol-rendered page with a custom React page. These are firm launch
capabilities.

This is the first major objection after the opening proof. The page must answer it
before the detailed responsibility and runtime model.

### Does the protocol mean the Web client controls business behavior?

No. The client renders Backlit definitions and submits actions. Application code
validates and performs the behavior.

### Are Mobile and MCP available?

Not at launch. They are planned next surfaces.

## Boundaries

- Do not turn this page into protocol documentation.
- Do not list every block, field kind, response type, or package.
- Do not explain connector implementation details.
- Do not repeat the complete AdonisJS or NestJS integration argument.
- Do not repeat the Internal Tools lock-in argument at full length.
- Do not present Mobile or MCP as available.
- Do not claim that Backlit is the only product with code ownership or self-hosting.
- Do not use current implementation gaps to remove a firm launch commitment.

## Page relationship

### What other pages establish

- Home establishes the category and the two visitor paths.
- Admin Panels owns the reuse-existing-application argument.
- Internal Tools owns the external-platform and connector argument.
- AdonisJS and NestJS own framework-specific installation and ecosystem proof.
- Ecosystem owns the catalog of hosts, connectors, and package-provided UIs.
- Demos own complete product proof.
- Docs own implementation details.
- Manifesto owns the long-term worldview.

### What this page owns

- The shared SDK, protocol, and renderer model.
- The distinction between runtime support, framework integrations, and starter choices.
- The boundary between application responsibilities and Backlit responsibilities.
- The relationship between embedded and standalone applications.
- The mechanism that composes application and package contributions.
- The operating-system model as a useful consequence of UI composition.
- The technical reason that Backlit is not an external platform, generated frontend,
  or automatic CRUD generator.
- The current and planned client surfaces at a high level.

## Voice posture

Use a sober and exact technical voice. The visitor is testing whether the abstraction
has a sound boundary.

Strong judgment is appropriate when it explains the product model. Useful source
language includes:

- `Software owns what gets rendered.`
- `Software owns what actions do.`
- `Backlit owns the UI vocabulary and its client implementations.`
- `The application remains the source of truth.`
- `Abstraction should remove work without taking away control.`

Do not add jokes or broad claims. Let diagrams, code, and responsibility boundaries
carry the page.

## Current layout constraints

The current page has:

- A navigation bar.
- A left-aligned hero.
- One two-column model section with a vertical diagram.
- One step list for deployment models.
- One final callout.

The existing components support split layouts, diagrams, steps, code-like boxes,
actions, and callouts. The current page does not show code, a working result, project
structure, or a clear next action.

The final design must work on narrow screens. Diagrams must keep a readable order when
they become one column. A definition, protocol sample, or project tree must remain
legible without horizontal scrolling where possible.

## Current page diagnosis

The current page has one useful core distinction: `Software decides. Backlit renders.`

It also has these problems:

- It does not explain the standalone Internal Tools path.
- It presents Mobile as an available client.
- It presents custom React extensions and complete page overrides as settled launch
  capabilities.
- It uses a deployment step list for concepts that are not all deployment models.
- It does not explain the request or action return path.
- It does not show proof.
- It does not provide a clear next action.
- Its footer repeats an Admin Panels claim as a site-wide message.

## Decisions recorded

- The page is a technical confidence page, not a smaller Home page.
- The embedded path appears before the standalone path because Admin Panels is the
  primary launch audience.
- Runtime support is not defined by the first-class framework integrations or the Hono
  scaffold.
- Web is the only available launch client.
- Mobile and MCP can appear only as clear post-launch direction.
- The page names the protocol because the protocol is central to the product model.
- The page uses representative mechanisms and proof instead of complete technical
  documentation.
- Custom React components, extensions, and complete page overrides are launch
  capabilities.
- The page includes a small `Web now; Mobile and MCP coming next` direction.
- The primary action is `Inspect a demo and its code`, subject to final button fit.
- The page explains UI composition before it introduces the operating-system
  model.
- Progressive frontend control appears directly after the opening proof. It states the
  cost of the abstraction and the React escape hatches before the detailed mechanism.
- The page uses the operating-system model as a mental model, not a literal product
  category.
- Visual implementation can expose a needed story change. Any change to the approved
  argument or claim ownership needs a proposed structural repair before it is applied.
- The active page argument is a guided tour of Backlit. It moves from the standard SDUI
  path to the JSON protocol, package contributions, multiple clients, extensions, and
  complete custom React pages.
- Runtime support and adoption paths appear as supporting context. They do not break the
  tour with a separate product-selection argument.
- The author revised the selected page argument on 2026-08-24 after story review.
- The author approved the tour copy map on 2026-08-24.

## Resolved approval questions

1. Custom React components and extensions are firm launch capabilities.
2. Complete React page overrides are firm launch capabilities.
3. The page will include a short `Web now; Mobile and MCP coming next` direction.
4. The primary action will be `Inspect a demo and its code`.
5. Package and application UI composition is part of the Architecture page.
6. The operating-system model will appear after the composition mechanism is clear.
