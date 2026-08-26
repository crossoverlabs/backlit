# Architecture page arguments

**Status:** The author approved the revised direction on 2026-08-24. The active
direction is `A tour of Backlit`. The earlier options remain as decision history. The
copy map is approved. No provisional hero or final copy is approved.

These arguments use the approved page brief. They organize the visitor's decision in
different ways. They are not section copy.

## Option A: The responsibility boundary

### Governing idea

Explain Backlit by showing the boundary between application responsibility and Backlit
responsibility. The page answers `Who owns what?` before it explains product parts.

### Visitor entry point

The visitor is concerned that Backlit will become another platform, take over business
logic, or create a restrictive abstraction.

### Progression

1. Orient the visitor around the responsibility boundary.
2. State the cost of the abstraction and show React extensions and full page overrides.
3. Show that application code defines the pages and owns action behavior.
4. Show that the SDK produces protocol data and Backlit Web renders it.
5. Trace a user action back through the protocol to application code.
6. Separate JavaScript runtime support from embedded and standalone adoption paths.
7. Show how application code and packages contribute pages and actions that Backlit
   composes.
8. Introduce the operating-system model as a consequence of composition.
9. Set client expectations: Web now; Mobile and MCP coming next.
10. Ask the visitor to inspect a demo and its code.

### Hero direction

Lead with the division of responsibility. The hero should make clear that Backlit
removes frontend implementation without taking ownership of application behavior.

### Technical mechanism

The mechanism appears immediately after the opening responsibility model. A compact
flow shows:

```text
Application definition
  -> Backlit SDK
     -> Backlit protocol
        -> Backlit Web
           -> user action
              -> application handler
```

### Skepticism

Answer the external-platform and business-logic objections early. Answer the abstraction
limit after the visitor understands the standard path.

### Strongest proof and visual requirements

- A responsibility map with `Your application`, `Backlit`, and `Your infrastructure`.
- A clear runtime marker for Node.js, Bun, and Cloudflare Workers.
- A definition and action example next to a rendered screen.
- A two-way request and action flow.
- A package-and-application contribution diagram that becomes one Backlit application.
- A small progression from standard definition to extension to full page override.

### Strengths

- Establishes the most important technical distinction.
- Directly answers ownership and lock-in concerns.
- Gives every product part a clear purpose.
- Supports both Admin Panels and Internal Tools without repeating either page.

### Risks

- Can feel abstract if proof appears too late.
- Can become a responsibility checklist instead of a page argument.
- Needs a strong code-and-result visual near the start.

## Option B: One system, two application paths

### Governing idea

Begin with the two ways to adopt Backlit. Then show how both paths converge on the same
SDK, protocol, and Web client.

### Visitor entry point

The visitor has seen both Admin Panels and Internal Tools and wants to know whether they
are separate products or one architecture.

### Progression

1. Present the embedded and standalone paths side by side.
2. State the cost of the abstraction and show React extensions and full page overrides.
3. Show what each path starts with and reuses.
4. Separate runtime support from framework and scaffold choices.
5. Converge both paths on the shared Backlit model.
6. Explain the SDK, protocol, and Web client.
7. Show what remains under customer control in both paths.
8. Show how both paths can compose pages and actions from application code and packages.
9. Introduce the operating-system model.
10. Set the Web, Mobile, and MCP direction.
11. Ask the visitor to inspect a demo and its code.

### Hero direction

Lead with one product that fits an existing backend or starts as a separate internal
tool.

### Technical mechanism

The mechanism appears after the two path comparison. A converging diagram shows:

```text
Existing backend             Standalone application
         \                         /
          Backlit TypeScript SDK
          Node · Bun · Workers
                    |
             Backlit protocol
                    |
                Backlit Web
```

### Skepticism

Answer product-scope confusion first. Explain responsibility and control after the
visitor sees the shared system.

### Strongest proof and visual requirements

- Two project trees or application diagrams.
- One shared definition and renderer model below both paths.
- An embedded example and a multi-source standalone example.
- A small client roadmap marker.

### Strengths

- Explains the complete launch product clearly.
- Gives equal technical legitimacy to both visitor paths.
- Makes the site-wide product model easy to remember.
- Creates clear links to AdonisJS, NestJS, and Internal Tools.

### Risks

- Can repeat work owned by the Home page.
- Can delay the deeper architectural distinction.
- Can make Architecture feel like a product-selection page.
- The secondary Internal Tools path can receive too much opening weight for the launch
  audience.

## Option C: From definition to screen and back

### Governing idea

Start with one concrete Backlit definition. Follow it to the rendered screen, then
follow a user action back to application code.

### Visitor entry point

The visitor does not want another conceptual diagram. The visitor wants to see what
Backlit code does.

### Progression

1. Show a short Backlit definition and its rendered screen.
2. State the cost of the abstraction and show React extensions and full page overrides.
3. Explain how the SDK turns the definition into protocol data.
4. Explain how Backlit Web renders the response.
5. Follow one action back to an application service.
6. Name the responsibility boundary revealed by the example.
7. Show where the same flow sits in embedded and standalone applications.
8. Show how more software contributions join the same operational application.
9. Introduce the operating-system model.
10. Set the client direction and invite the visitor to inspect the full demo.

### Hero direction

Lead with a concrete promise: inspect the path from application code to a working
screen without a separate frontend implementation.

### Technical mechanism

The mechanism is the page argument. Code, protocol, UI, and action handling appear in
the first part of the page.

### Skepticism

The example answers whether Backlit is generated CRUD or a hidden platform. A later
responsibility summary makes the broader distinction explicit.

### Strongest proof and visual requirements

- A real definition that is short enough to scan.
- Its protocol output, reduced to the fields needed for understanding.
- The rendered Web result.
- An action handler that calls an existing service.
- An embedded and standalone placement diagram.

### Strengths

- Gives the visitor proof immediately.
- Makes the protocol concrete.
- Shows that application code owns behavior.
- Creates a natural transition to the demo and source code.

### Risks

- One example can make the product look smaller than it is.
- Too much code can make the page feel like documentation.
- The visitor can miss the ownership argument if the example dominates the scan.
- The selected example must be stable and representative at launch.

## Recommendation: Option A with an Option C proof opening

Use the responsibility boundary as the governing argument. It is the strongest and most
durable distinction for the Architecture page.

Open with a compact definition-to-screen proof from Option C before the complete
responsibility model. This prevents Option A from becoming abstract. Use one contained
section from Option B to explain the embedded and standalone paths after the shared
mechanism is clear.

The combined progression is:

1. Show one definition and the rendered screen.
2. State the cost of the frontend abstraction and show the React escape hatches.
3. State the application and Backlit responsibility boundary.
4. Trace the definition through the SDK, protocol, and Backlit Web.
5. Trace an action back to application code.
6. Place the same model inside embedded and standalone applications.
7. Separate Node.js, Bun, and Cloudflare Workers support from framework and scaffold
   choices.
8. Show how application code and packages contribute pages and actions that Backlit composes
   into one operational application.
9. Introduce the operating-system model as a useful result of that mechanism.
10. Show Web now; Mobile and MCP coming next.
11. Invite the visitor to inspect the complete demo and its code.

This combination keeps the page concrete, gives the architecture a clear argument, and
prevents the two adoption paths from turning the page into a second Home page.

## Selection

The author first approved the recommended combination on 2026-08-24. Later visual and
story review exposed a stronger structure. The active selection is the tour below.

## Active selection: A tour of Backlit

### Governing idea

Guide the visitor through Backlit in the order that the product reveals itself. Start
with the standard SDUI path. Then show what the JSON protocol enables, how software can
bring its own UI, how clients consume the protocol, and where developers can extend or
leave the abstraction.

This is not an objection-led page. Each architectural layer creates the reason to see
the next layer.

### Progression

1. Backlit abstracts common UI primitives behind one server-side API and renders the
   result through SDUI.
2. The SDK produces JSON protocol data that separates server-side definitions from a
   client implementation.
3. Because the protocol is JSON and resources are registered, application code and
   packages can contribute pages and actions to one Backlit application.
4. The same protocol can support more than one client. Web is available at launch;
   Mobile and MCP come next.
5. Extensions add new Backlit primitives as a first-class server-and-client pair. The
   client half uses plain React and JSX.
6. A custom React page can leave the protocol path when fitting the page into the
   protocol costs more than it saves.
7. The visitor can inspect the complete tour in a real application and its source.

### Supporting placement

Runtime support and adoption paths remain important facts, but they do not interrupt
the tour with a separate product-selection section:

- Show Node.js, Bun, and Cloudflare Workers beside the TypeScript SDK.
- Show existing-backend and standalone use as two placements of the same model.
- Link AdonisJS, NestJS, and the Hono starter as start paths near the final action.

### Why this supersedes the earlier selection

- It follows the product instead of a list of visitor objections.
- It makes package-provided UI feel like a new capability, not an expected FAQ.
- It gives extensions and custom pages enough space to explain the cost and escape
  hatches of the abstraction.
- It places the multi-client direction before the frontend escape hatches, where the
  JSON protocol makes it a natural next step.
