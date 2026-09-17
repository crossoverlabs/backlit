# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML and CSS drafts. The production website stack is not selected.

## Users

The primary user is a JavaScript or TypeScript developer who has an existing backend
application and needs an admin panel. AdonisJS and NestJS developers have first-class
start paths.

The secondary user needs a standalone internal tool that can connect to existing
databases, APIs, and files.

## Product Purpose

Backlit is developer software for admin panels and internal tools. Developers define
resources, pages, and actions in application code. Backlit Web renders the repeated
frontend work required to operate them.

Backlit supports two adoption paths:

1. Add Backlit to an existing JavaScript or TypeScript backend.
2. Create a standalone Backlit application.

## Positioning

Backlit removes repeated frontend implementation without moving the application into
an external development or production platform. An embedded application can reuse its
existing authentication, authorization, services, domain logic, and data access.

Backlit is designed to work with the coding agents developers already use. AI is an
optional development tool, not a Backlit dependency.

## Operating Context

- Backlit definitions live in the customer's repository.
- Developers work through normal Git, testing, code review, and CI workflows.
- The TypeScript SDK works with Node.js, Bun, and Cloudflare Workers.
- AdonisJS and NestJS have dedicated first-class integration paths.
- Hono, Drizzle, and Better Auth form the default standalone scaffold.
- Standalone applications can connect to databases, APIs, spreadsheets, and files.
- Developers can use Claude, Codex, Cursor, another coding agent, or no AI.

## Capabilities and Constraints

- Backlit Web is the launch client.
- Mobile and MCP are post-launch directions and must not read as available at launch.
- The standard Backlit vocabulary covers pages, navigation, tables, forms, fields,
  filters, actions, confirmations, metrics, charts, layouts, and workflows.
- Customers own their application code and run production on controlled infrastructure.
- Local creation and development are free. Production deployment requires a commercial
  license for one application.
- React extensions and complete React page overrides are launch commitments, but their
  detailed story belongs to the Architecture page.

## Brand Commitments

- Use direct and technically credible language.
- Never use eyebrow text on a page or section.
- Do not describe Backlit as a generated frontend.
- Avoid the word `interface` when `UI`, `page`, `screen`, or another precise term works.
- Do not present AdonisJS or NestJS as the limits of the admin-panel path.
- Do not attack external platforms or adjacent frontend libraries.

## Evidence on Hand

- Product and launch facts: `PRODUCT-FACTS.md`.
- Site-wide messaging decisions: `site-messaging.md`.
- Product principles: `02-product-principles.md`.
- Product model: `03-product-model.md`.
- Working applications and definitions exist elsewhere in the repository.
- Final launch screenshots, connector inventory, and public demo URLs remain open.

## Product Principles

1. Backlit handles repeated frontend work while the application owns data and behavior.
2. The customer owns the codebase and controls production infrastructure.
3. Backlit works with existing frameworks, data access, and engineering workflows.
4. First-class integrations improve an adoption path without defining the SDK boundary.
5. Product claims must distinguish launch commitments from post-launch directions.
