# Backlit product facts

This file defines the product facts that can control website claims. It describes the
planned launch product. The current implementation does not limit a launch commitment.

## Status terms

- **Launch commitment:** Backlit will provide this capability when the website becomes
  public.
- **Post-launch direction:** Backlit plans to provide this capability after launch.
- **Open decision:** The website must not make a precise claim until this decision is
  complete.
- **Current proof:** The repository or a demo provides evidence for the claim.

## Product

**Status: Launch commitment**

Backlit is developer software for admin panels and internal apps. The approved
site-wide term is `internal app`, not `internal tool` (author decision, 2026-08-25).
The homepage positions Backlit as `The operating system for your back office`.

Developers define pages and actions in code. Backlit represents those definitions
through its protocol and renders them with the Backlit Web client.

Admin panels and internal apps use the same SDK, protocol, and Web client. They use
different ways to start and deploy an application.

## Runtime support

**Status: Launch commitment**

The Backlit TypeScript SDK works with major JavaScript runtimes, including:

- Node.js.
- Bun.
- Cloudflare Workers.

Runtime support is separate from framework integration. AdonisJS and NestJS are
first-class framework paths. Hono is the default standalone scaffold. These choices do
not define the limits of the SDK.

## Admin panel path

**Status: Launch commitment**

A developer can add Backlit to an existing JavaScript or TypeScript backend.

This path lets the developer reuse application capabilities. These capabilities can
include authentication, authorization, services, domain logic, and data access.

Backlit will provide dedicated integration packages for AdonisJS and NestJS. The
AdonisJS integration will have deep support for the framework and its package
ecosystem.

An ecosystem package can contribute Backlit pages and actions for the domain that
it owns.

## Modules

**Status: Launch commitment**

Backlit provides ready-made first-party modules. A module is a package that provides
Backlit pages and actions for the domain that it owns.

The launch modules are:

- Support.
- Feedback.
- Newsletters.
- Feature flags.

Each named module must exist when the website becomes public. Do not name other
modules in public copy without author confirmation.

## Internal app path

**Status: Launch commitment**

A developer can create a separate Backlit application. The default launch scaffold
uses:

- Hono as the application framework.
- Drizzle as the ORM.
- Better Auth as the authentication layer.

The application can connect to more than one data source. Backlit will provide
first-party connectors for common databases, APIs, and files. PostgreSQL, Airtable,
and Excel are representative examples. The final launch list is an open decision and
does not change the main product argument.

The standalone application uses the same Backlit model and Web client as an
embedded admin panel.

## Clients and surfaces

### Web

**Status: Launch commitment**

Backlit Web is the client available at launch.

### Mobile

**Status: Post-launch direction**

A Backlit Mobile client is planned after launch. Public copy must not present Mobile as
available at launch.

### MCP

**Status: Post-launch direction**

MCP support is planned after launch. Public copy must not present MCP support as
available at launch.

The marketing website can set this direction without documenting the MCP design.

## Ownership and infrastructure

**Status: Launch commitment**

- Backlit definitions remain in the customer's codebase.
- The customer keeps ownership of the application code.
- The customer runs the application on infrastructure that they control.
- Backlit does not require an external application platform for production execution.
- Developers can use their current coding agent. Backlit does not require a proprietary
  AI development environment.

Code ownership and self-hosting are important product properties. They do not need to
be unique properties to be useful to a buyer.

## Progressive frontend control

**Status: Launch commitment**

- Developers can add custom React components and extensions.
- Developers can replace a complete protocol-rendered page with a custom React page.
- Standard Backlit definitions remain the main path for screens that fit the
  Backlit vocabulary.

The Architecture page must show that the abstraction has an exit without turning the
page into React extension documentation.

## Licensing

**Status: Launch commitment**

- A developer can create an application for free.
- A developer can develop and run the application locally for free.
- A production deployment requires a commercial license.
- Each paid plan licenses one production application.

The planned prices are:

- **Core plan:** $25 per month, billed yearly, for one application.
- **Advanced plan:** $125 per month, billed yearly, for one application.

The advanced plan includes features such as SSO, RBAC, and audit logs. Plan names and
the complete feature boundary are open decisions.

## Primary website actions

**Status: Launch commitment**

The two product start actions are:

- Create a new standalone Backlit application.
- Add Backlit to an existing AdonisJS or NestJS application.

The purchase action supports production deployment. It is not the only first action
for a developer.

## Claims that need careful scope

### Build without another application

This claim applies to the embedded admin panel path. It does not apply to a standalone
internal tool, because that path creates a separate application.

### Your application is already the platform

This claim applies most strongly to an admin panel that uses an existing application.
It is not the main argument for a standalone internal tool.

### Web and Mobile from one definition

The protocol supports the product direction, but Mobile is not available at launch.
Launch copy must describe Mobile as coming next.
