# Backlit Proof Plan

Positioning claims should be supported by visible product evidence. This document maps the most important claims to the proof Backlit should create.

## Proof principle

A developer should not have to take Backlit's architectural or productivity claims on faith.

Whenever possible, the website should let them:

1. See the finished application.
2. Interact with a live demo.
3. Inspect the Backlit code that created it.
4. Understand which existing application code is being reused.

Because Backlit packages may be distributed through a private registry, demo application source can still be made public while package distribution remains commercial.

## Claim: Backlit can build serious internal software

### Proof

Create complete demo applications rather than isolated component examples.

Initial demos should include different operational domains and increasing complexity.

#### SaaS Admin

Suggested stack: NestJS + Prisma + Better Auth.

Demonstrate:

- Customers.
- Subscriptions.
- Invoices.
- Account state.
- Plan changes.
- Suspension actions.
- Billing history.
- Authorization around sensitive actions.

#### Commerce Operations

Suggested stack: AdonisJS + Lucid.

Demonstrate:

- Orders.
- Customers.
- Inventory.
- Payment state.
- Fulfillment workflows.
- Refund actions that call existing payment services.
- Notes and operational history.

#### Support Console

Suggested stack: Hono + Drizzle + Better Auth.

Demonstrate:

- Account inspection.
- Events.
- Feature flags.
- Impersonation.
- Operational actions.
- Issue resolution workflows.

## Claim: Backlit reuses existing business logic

### Proof

Show source code where Backlit actions call application services directly.

For example:

```ts
refund: action({
  authorize: ({ user, order }) => user.can('refund', order),
  run: ({ order }) => payments.refund(order),
})
```

The surrounding demo should make clear that `payments.refund` is existing application logic rather than a second Backlit-specific implementation.

## Claim: Backlit works with existing coding agents

### Proof

Show an actual agent workflow prominently on the homepage.

Example prompt:

> Add Backlit to this project and create an admin for customers, subscriptions and invoices. Reuse the existing auth and services.

The demonstration should provide two views of the result:

- **See output** — the rendered Backlit interface.
- **See code** — the Backlit definitions produced by the agent.

The purpose is not to claim proprietary AI. It is to demonstrate that Backlit fits the AI development workflow developers already have.

## Claim: Backlit works with the existing stack

### Proof

Show three clear compatibility categories rather than a generic integration logo wall.

### Any framework

Examples: AdonisJS, NestJS, Hono, Fastify.

Demonstrate that Backlit is not itself another application framework.

### Any ORM

Examples: Drizzle, Prisma, Lucid, Kysely.

Demonstrate that Backlit can operate through the application's existing models, queries, repositories, and services.

### Any coding agent

Examples: Claude Code, Codex, Cursor.

Demonstrate that Backlit does not require a proprietary AI environment.

## Claim: Software packages can bring their own interfaces

### Proof

The strongest initial proof should come from first-party AdonisJS packages because their interface definitions can be designed alongside Backlit.

Potential examples:

- i18n package → translations interface.
- Queue package → jobs and workers interface.
- Auth package → users and sessions interface.
- Payments package → customers, subscriptions, and transactions interface.

Show that installing or enabling the package causes its Backlit interface to become part of the overall application.

This is important evidence for the larger operating-system/product-model thesis.

## Claim: Backlit can go beyond standard SDUI

### Proof

This does not need to occupy significant homepage space.

Create an architecture/explanation page that visually walks through increasing levels of control:

1. Embed Backlit in an existing backend.
2. Create a separate Backlit application in the same codebase.
3. Add custom React extensions using Backlit's design system.
4. Replace an SDUI page with bespoke React.

The goal is to answer the predictable technical objection: "What happens when the abstraction is not enough?"

## Claim: Web and Mobile share the same application interface

### Proof

Show one operational domain across both clients.

For example:

- Desktop: orders table, filters, order details, bulk operations.
- Mobile: focused picking/fulfillment workflow for warehouse operators.

The demonstration should make clear that both are backed by the same Backlit definitions and application capabilities rather than two separately built products.

## Claim: Backlit keeps the application under developer control

### Proof

Provide a concise architecture visualization showing:

```text
Your application
  auth · database · services · permissions
            ↓
       Backlit SDK
            ↓
      Backlit Protocol
       ↙           ↘
     Web          Mobile
```

Pair this with a real project tree showing Backlit definitions living inside the application's repository.

## Claim: Backlit avoids per-user economics

### Proof

Pricing should be explicit and easy to understand.

If the paid hypothesis remains $99/project and $299 unlimited, show clearly that both include unlimited internal users and do not meter AI usage, hosting, or application activity.

The pricing itself becomes evidence for the broader product philosophy.

## Proof inventory

Maintain this table as the product evolves.

| Positioning claim | Primary proof | Status |
|---|---|---|
| Build internal tools without another app | Full demo applications | Planned |
| Reuse existing business logic | Demo source calling existing services | Planned |
| Works with any framework | AdonisJS, NestJS, Hono examples | Planned |
| Works with any ORM | Drizzle, Prisma, Lucid examples | Planned |
| Works with existing coding agents | Prompt → output/code demo | Planned |
| Packages can contribute interfaces | AdonisJS official package interfaces | Planned |
| Web + Mobile | Same domain rendered across clients | Planned |
| Progressive control | Architecture journey page | Planned |
| Code ownership | Public demo source + project structure | Planned |
| Your infrastructure | Architecture/deployment documentation | Planned |
| No per-user tax | Public pricing | Hypothesis |
