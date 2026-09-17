# Backlit Current Offering

This document describes the product currently being taken to market. Unlike the core thesis and principles, it is expected to change frequently.

> **Status:** Working definition for the initial Backlit offering. Exact launch scope should be updated as implementation decisions are finalized.

## Product

Backlit is developer software for building admin panels and internal tools from an existing backend application.

Developers describe interfaces and actions in code. Backlit emits/consumes the Backlit protocol and renders those interfaces through Backlit clients.

## Initial SDK

- TypeScript SDK.
- Framework-independent core.
- First-class starters and integration experiences for selected TypeScript stacks.

## First-class stack experiences

Initial launch targets include:

- AdonisJS.
- NestJS.
- Hono + Drizzle + Better Auth.

Additional framework, ORM, and authentication support can be added without changing the underlying Backlit model.

## Framework support

Backlit's core model is intended to work with any backend framework.

First-class experiences can provide better defaults, installation flows, package-provided interfaces, and coding-agent context for popular frameworks.

## ORM and data-layer support

Backlit does not require its own ORM.

Developers can expose data using the models, queries, repositories, or services already present in their application.

First-class experiences may include Drizzle, Prisma, Lucid, Kysely, and other popular TypeScript data layers.

## Coding agents

Backlit is designed to work with the coding agents developers already use, including:

- Claude Code.
- Codex.
- Cursor.
- Other code-aware agents capable of operating on the application repository.

A developer should be able to prompt an agent to add or modify a Backlit interface and inspect the resulting Backlit code.

Backlit does not require an AI agent and does not require purchasing AI credits from Backlit.

## Interface capabilities

The initial interface vocabulary is expected to cover the primitives required for production admin and operational software, including concepts such as:

- Pages and navigation.
- Tables and paginated tables.
- Detail views.
- Forms and fields.
- Filters and search.
- Actions and row actions.
- Confirmations.
- Metrics and charts.
- Layout primitives.
- Workflows.

The exact launch set should be maintained alongside product implementation.

## Clients

### Web

Backlit Web renders Backlit protocol definitions as production-ready browser interfaces.

### Mobile

Backlit's product direction includes a Mobile client capable of rendering the same underlying Backlit interface definitions in a mobile-appropriate experience.

The launch status of Mobile should be stated explicitly in public material rather than implied if it is not available on day one.

## Package-provided interfaces

Software packages can emit Backlit interface definitions themselves.

Within the AdonisJS ecosystem, this can eventually allow official packages to contribute interfaces such as:

- i18n → translation management.
- Auth → users, sessions, and relevant auth operations/configuration.
- Payments → customers, subscriptions, transactions, and gateway information.
- Queues → jobs, workers, failures, retries, and monitoring.

The application developer can combine these package-provided interfaces with interfaces for their own domain.

## Deployment models

Backlit can be used in multiple ways:

- Embedded inside an existing backend application.
- As a separate application inside the same larger codebase/monorepo.
- With custom React extensions using Backlit's design system.
- With bespoke React overrides for individual SDUI pages.

## Ownership and infrastructure

- Backlit definitions remain in the customer's codebase.
- Application logic executes on customer-controlled infrastructure.
- Existing authentication, authorization, services, and data access can be reused.
- Backlit does not require a separate hosted application runtime for core operation.

## Commercial model under consideration

The current paid-product hypothesis is deliberately simple:

- **$99/year per project.**
- **$299/year for unlimited projects.**

The intended pricing philosophy is:

- No per-internal-user seats.
- No AI credit system.
- No hosting markup for infrastructure the customer already operates.
- No usage billing for operating the customer's own software.

Pricing remains a hypothesis until validated through real purchasing behavior.
