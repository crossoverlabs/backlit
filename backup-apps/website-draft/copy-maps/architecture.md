# Architecture copy map

**Status:** Approved by the author on 2026-08-24. The active page argument is `A tour of
Backlit`. No provisional hero or final copy is approved.

## Tour principle

The page guides the visitor through Backlit in product order. It does not organize the
story as a list of objections.

Each stop must create the reason for the next stop:

1. The shared authoring API removes routine UI implementation.
2. The API produces a JSON protocol for SDUI clients.
3. The JSON boundary lets packages bring pages and actions into an application.
4. The same protocol can support more than one client.
5. Extensions add new primitives when the shared vocabulary is not enough.
6. Custom React pages leave the protocol path when its cost exceeds its benefit.
7. A real application and its source prove the complete model.

## Page-wide scan

The headline-only scan must communicate:

1. Define common admin UI through one server-side API.
2. Backlit turns those definitions into JSON that its clients render.
3. Software packages can bring their own Backlit pages and actions.
4. Web is available now. Mobile and MCP come next.
5. Extend Backlit with new server-side primitives and React components.
6. Use a complete custom React page when the protocol is the wrong tradeoff.
7. Inspect the product and its source.

## Section 1: The standard Backlit path

### Visitor question

What work does Backlit remove?

### Claim

Backlit abstracts the common UI primitives used by admin panels and internal tools.
Developers define pages, tables, forms, fields, actions, navigation, and layout intent
through one TypeScript authoring API.

### Headline job

Show that Backlit replaces routine frontend implementation with a shared server-side
vocabulary.

### Support

Explain server-driven UI on first use. The developer writes Backlit definitions in
server-side code. Backlit Web renders the result. The developer does not write the
standard table, form, filter, action, navigation, and state implementation again.

Make the tradeoff visible: the standard path gives Backlit control of how its
primitives render. That choice is what removes frontend work.

### Proof

Show a small, real Backlit definition next to the screen that it produces. Use code
from a selected launch demo. Do not invent syntax for the marketing page.

### Visual role

Use a definition-and-result pair. The code and screen must be readable as one unit. The
visual should point from declared primitives to their rendered parts.

### Objection

Is Backlit only automatic CRUD?

No. Developers and packages explicitly define pages, fields, actions, and workflows.
Backlit removes primitive implementation; it does not decide the product domain.

### Action

Primary: `Inspect a demo and its code`.

The page can repeat this action at the end after the visitor completes the tour.

### Voice opportunity

Start with confidence and restraint. Do not call the abstraction magical or free.

## Section 2: The JSON protocol

### Visitor question

How do server-side definitions become a working screen?

### Claim

The Backlit SDK turns server-side definitions into JSON protocol data. A Backlit client
reads that data and renders the page. User actions return to server-side application
handlers.

### Headline job

Make JSON the visible boundary between authored definitions and rendered clients.

### Support

Show the shortest useful runtime path:

1. A client requests a page.
2. A resolver reads application services or data sources.
3. The SDK returns Backlit protocol JSON.
4. The client renders the protocol.
5. A submitted action returns to an application handler.

State the ownership boundary inside the tour:

- Application code owns data access, authentication, authorization, services, and
  action behavior.
- Backlit owns the authoring vocabulary, protocol, and client implementations.
- The host owns routes, URLs, deployment, and infrastructure.

Show runtime support without breaking the tour. The TypeScript SDK works with Node.js,
Bun, and Cloudflare Workers. AdonisJS and NestJS are first-class integrations. Hono,
Drizzle, and Better Auth form the default standalone starter.

### Proof

Use one real definition, a reduced JSON response, the rendered screen, and an action
handler that calls an existing service.

### Visual role

Use a two-way tour diagram:

```text
Backlit definition
  -> protocol JSON
     -> client renders page
        -> user action
           -> application handler
```

Place Node.js, Bun, and Cloudflare Workers as runtime markers beside the SDK. Do not put
them in the client row.

### Objection

Does the client own data or business behavior?

No. The JSON response describes the page. Application code resolves data and performs
actions.

### Action

Supporting link: `Read the protocol documentation`.

### Voice opportunity

Use exact technical language. Avoid the operating-system metaphor here.

## Section 3: Software can bring its own UI

### Visitor question

What becomes possible because the protocol is JSON and resources are registered?

### Claim

Application code and installed packages can register resources and provide Backlit
pages and actions. Backlit composes these contributions into one operational
application.

### Headline job

Introduce the new paradigm: software can ship the UI needed to operate its domain.

### Support

Explain that the Backlit definition does not have to live only in the host application.
A queue package can provide jobs, workers, failure views, and retry actions. A payments
package can provide customers, subscriptions, transactions, and refund actions. The
application can add its own orders, support, and moderation work.

Distinguish a connector from a package-provided UI:

- A connector gives Backlit code access to a database, API, or file.
- A UI package provides domain-specific resources, pages, and actions.

After the mechanism is clear, introduce the operating-system model:

- Backlit provides the UI environment.
- Software brings operational applications into that environment.
- The protocol is the contract with Backlit clients.

Do not say that Backlit is literally an operating system.

### Proof

Show at least two real implementations:

- One package-provided UI.
- One host-application contribution.

The final page must not label a planned package as available proof.

### Visual role

Use a many-to-one composition diagram. Show package and application contributions
becoming one navigation and page structure before the protocol reaches a client.

### Objection

Is this a real mechanism or only an operating-system metaphor?

Registration, composition, and working package examples must answer this. The metaphor
only names the result.

### Action

Supporting link: `Explore the Backlit ecosystem`.

### Voice opportunity

This is the strongest place for founder conviction. Backlit is introducing a new way
for software to carry its operational UI.

## Section 4: One protocol, several clients

### Visitor question

What else can render Backlit protocol JSON?

### Claim

The protocol is independent of one client. Backlit Web is available at launch. Mobile
and MCP support come next.

### Headline job

Show that software defines the product once while each client implements the Backlit
vocabulary for its own surface.

### Support

Explain that clients do not need identical presentation. Web, Mobile, and MCP can use
the same Backlit definitions while adapting how they present and operate each
primitive.

Do not document Mobile or MCP mechanics. Set the status boundary clearly:

- Web: available at launch.
- Mobile: coming next.
- MCP: coming next.

### Proof

Use protocol-to-client status markers. Do not simulate future Mobile or MCP screens.

### Visual role

Continue the protocol line from the previous tour stops and branch it toward Web,
Mobile, and MCP. Mark availability in the diagram.

### Objection

Are Mobile and MCP available at launch?

No. They are the next planned clients.

### Action

No separate action is required.

### Voice opportunity

Use restraint. The architecture is the claim; the roadmap does not need hype.

## Section 5: Extend the Backlit vocabulary

### Visitor question

What if Backlit does not have the primitive that my product needs?

### Claim

Extensions are the first-class way to add custom primitives to Backlit. An extension
has a server-side API and frontend components written in plain React and JSX.

### Headline job

Show that the shared vocabulary can grow without forking Backlit or abandoning the
protocol.

### Support

Explain both parts of an extension:

- The server part adds authoring methods, protocol data, validation, and other runtime
  behavior needed by the primitive.
- The client part renders that protocol data through React and JSX.

The two parts use the same extension identity so the client can verify that it can
render the server output.

Extensions are not an emergency escape hatch. They are a supported way to expand the
system while keeping the benefits of the protocol and multiple clients.

### Proof

Show at least one real extension from server declaration to rendered component. Use a
second compact implementation if it explains a different extension capability.

### Visual role

Use a paired extension diagram:

```text
Server extension                   Client extension
authoring API · protocol data  <-> React · JSX · rendering
```

Show the extension inside the same Backlit application as standard primitives.

### Objection

Do extensions require a private frontend language or framework?

No. Frontend components use plain React and JSX.

### Action

Primary supporting action: `Read the extension development guide`.

The link must point to an in-depth guide that exists at launch.

### Voice opportunity

Be direct and technical. The two-part model and working implementation provide the
confidence.

## Section 6: Leave the protocol when it stops helping

### Visitor question

What if an entire page costs more to express through the protocol than it saves?

### Claim

A Backlit application can use complete custom pages written in React and JSX. Standard
Backlit pages and custom frontend pages can coexist.

### Headline job

State the final escape hatch: use the protocol while it removes work, and leave it for
a page when it does not.

### Support

Say the tradeoff without hiding it. The Backlit protocol gives speed, consistency, and
client portability for screens that fit its vocabulary. A bespoke page gives complete
frontend control but returns frontend implementation and maintenance to the team.

The developer chooses the boundary page by page.

### Proof

Show one application with:

- Standard protocol-rendered pages.
- An extension-provided primitive.
- One complete custom React page.

### Visual role

Use a progression that shows increasing frontend control and increasing frontend work:

```text
Standard Backlit page -> Extension -> Custom React page
```

Do not use only a feature checklist. The visual must show that all three can coexist.

### Objection

Will Backlit trap every page inside SDUI?

No. The application can replace a complete page when the protocol is the wrong
tradeoff.

### Action

Supporting link: `Read the custom page guide` if this guide exists at launch.

### Voice opportunity

Use the founder's direct judgment: an abstraction should remove work without taking
away control.

## Section 7: Inspect the complete tour

### Visitor question

Can I verify all of this in a real application?

### Claim

The visitor can inspect the running product, its Backlit definitions, protocol data,
package contributions, extension code, custom React page, and application handlers.

### Headline job

End with proof that covers the tour, not another summary claim.

### Support

Tell the visitor exactly what the selected demo proves. Link to the running application
and the exact source repository or source view.

Show start paths as supporting actions:

- Add Backlit to AdonisJS.
- Add Backlit to NestJS.
- Create a standalone Backlit application.

### Proof

Use one complete demo where possible. If one demo cannot prove the package and custom
frontend stories, use a second focused implementation. Do not create a generic logo
wall.

### Visual role

Use a final product-and-source preview that connects back to the first tour stop.

### Objection

Is the tour only diagrams and future intent?

The direct product and source links must answer this.

### Action

Primary: `Inspect the demo and its code`.

Secondary: `Read the documentation`.

### Voice opportunity

End directly. Do not add urgency or a repeated sales pitch.

## Required visual assets

1. A real Backlit definition and its rendered Web screen.
2. A definition-to-JSON-to-client round-trip diagram.
3. Node.js, Bun, and Cloudflare Workers runtime markers.
4. Two real package or application contributions composed into one Backlit app.
5. Web, Mobile, and MCP status markers.
6. A real extension with its server and React parts.
7. Standard page, extension, and custom React page shown in one application.
8. A final demo and source preview.

Several tour stops should reuse one application. The page does not need eight unrelated
visual styles.

## Layout and story risks

- The tour can become documentation if every stop explains its complete API.
- The JSON section can become a protocol reference instead of a mental model.
- The package section can become an Ecosystem catalog instead of introducing the new
  paradigm.
- The client section can give too much space to Mobile and MCP before they ship.
- The extension and custom-page sections can blur together. Keep their boundaries
  explicit: an extension expands Backlit; a custom page leaves the protocol for that
  page.
- Runtime and starter information can interrupt the tour. Keep it as supporting context
  beside the SDK and final start actions.
- Visual implementation can expose a better merge or transition. Propose structural
  changes before changing the approved tour order or claim ownership.

## Open implementation inputs

- Select the launch demo used for the standard Backlit path and JSON tour.
- Select at least two real package or application contributions.
- Select the extension implementation used as proof.
- Confirm the in-depth extension development guide and URL.
- Select a complete custom React page used beside standard Backlit pages.
- Confirm the custom page guide and URL if the page links to one.
- Confirm direct demo, source, documentation, and start-path URLs.
