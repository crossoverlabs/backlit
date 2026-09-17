# Backlit Product Model

This document defines the conceptual pieces of Backlit and how they relate to one another.

## The model

```text
                         Application
                              │
          ┌───────────────────┼───────────────────┐
          │                   │                   │
      Queue package       Auth package       App domain
          │                   │                   │
          │ Backlit           │ Backlit           │ Backlit
          │ definition        │ definition        │ definition
          └───────────────────┼───────────────────┘
                              │
                       Backlit Protocol
                              │
                  ┌───────────┴───────────┐
                  │                       │
             Backlit Web             Backlit Mobile
```

The application is the source of truth. Its software contributes interface definitions. Those definitions are represented through the Backlit protocol and rendered by Backlit clients.

## Backlit definitions

A Backlit definition is authored by software that wants to expose an operational interface.

For example, a queue package might define a Jobs page, a paginated jobs table, columns for ID/queue/status/attempts, filters for queue and status, row actions for retry/delete/inspect/promote, and a job detail page with logs and metadata.

The package also owns the behavior behind those actions.

Backlit does not infer this interface from the package's data structures. The package author specifies it because they understand the domain.

## Backlit protocol

The Backlit protocol is the platform-independent representation of a Backlit interface.

It describes interface structure using Backlit primitives and connects interface elements to capabilities exposed by the software.

The protocol is the boundary between software and Backlit clients. Software producing it does not need to know whether the interface will ultimately be rendered on Web, Mobile, or another future client.

## Backlit vocabulary

Backlit defines a common vocabulary for operational interfaces, including concepts such as:

- Pages
- Navigation
- Layouts
- Tables and paginated tables
- Detail views
- Forms and fields
- Filters
- Actions
- Charts and metrics
- Confirmations
- Workflows

The vocabulary is intentionally higher level than raw frontend components.

Software describes an operational interface using these primitives. Backlit clients implement them.

## Backlit clients

Backlit clients render the Backlit protocol. The initial clients are Web and Mobile.

A client is responsible for implementing Backlit primitives appropriately for its platform.

For example, software may specify a paginated table with four row actions. Backlit Web may render those actions in a desktop table interface while Backlit Mobile may present the same underlying definition using a mobile-appropriate interaction.

The software owns the structure and available operations. The client owns the platform-specific implementation of the primitives.

## Interface contributors

A Backlit application can receive interface definitions from multiple parts of the software system.

```text
@adonisjs/i18n
  → Translations

@adonisjs/queue
  → Jobs
  → Workers

@adonisjs/auth
  → Users
  → Sessions

Payments package
  → Customers
  → Subscriptions
  → Transactions

Application domain
  → Orders
  → Vendors
  → Support
```

Backlit composes those definitions into a single operational application.

The word "integration" may be too weak for this relationship. These packages are not merely data sources connected to Backlit; they contribute portions of the application's interface.

Final terminology should be decided as the API takes shape. Candidate concepts include modules, applications, capabilities, or interface contributors.

## Application-specific interfaces

The application's own domain code participates in exactly the same model.

Developers can define interfaces around their services, models, permissions, and business actions. An Orders interface can display order data, provide filters, show payment and fulfillment state, and expose actions that call the application's existing refund or fulfillment services.

There is no conceptual distinction between an interface contributed by a package and one authored by the application itself. Both describe operational interfaces through Backlit.

## Deployment models

### Embedded in the existing backend

Backlit lives directly inside the primary backend application and calls its services and domain code.

### Separate application in the same codebase

A Backlit application exists as a separate app/package inside a monorepo or larger codebase while importing shared domain packages and services.

### Extended Web client

Developers use React and Backlit's design system to add custom frontend functionality alongside standard Backlit interfaces.

### Bespoke page overrides

Individual SDUI pages are replaced with bespoke React implementations when the interface no longer fits Backlit's standard vocabulary.

These are different levels of control over the same underlying product model rather than separate Backlit products.
