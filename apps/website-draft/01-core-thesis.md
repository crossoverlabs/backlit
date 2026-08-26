# Backlit Core Thesis

## Software should be able to describe its own operational interface

Software already understands its domain.

A queue package knows what a job is, which information matters about it, how jobs should be filtered, and which operations can be performed on them. An authentication package understands users and sessions. A payments package understands customers, subscriptions, transactions, refunds, and payment methods.

Backlit gives software a standard vocabulary for describing the interface to those capabilities.

A queue package can say: render jobs as a paginated table, show these columns, provide these filters, and expose these four actions on every row.

The software decides what should be rendered and how the information should be structured. It also owns the behavior behind every action.

Backlit provides the interface primitives and implements those primitives across its clients.

> **Software owns what gets rendered.**  
> **Software owns what actions do.**  
> **Backlit owns the interface vocabulary and its client implementations.**

## Applications should compose interfaces from their software

An application is assembled from many pieces of software. Some belongs to the application itself. Some comes from frameworks, packages, and infrastructure libraries.

Each of those pieces should be able to contribute to the application's operational interface.

An i18n package can contribute translation management. A queue package can contribute jobs, workers, and retry actions. An authentication package can contribute users and sessions. A payments package can contribute customers, subscriptions, and transactions. The application's own domain code can contribute orders, vendors, moderation workflows, support operations, or anything else specific to the product.

Backlit composes those interface definitions into one coherent operational application.

This makes the operating-system analogy useful as an internal product model:

- **Backlit provides the environment.**
- **Software contributes applications to that environment.**
- **The Backlit protocol is the contract between them.**

## Interfaces should travel with the software that understands them

The software author understands their domain better than Backlit does.

Backlit should not attempt to infer that every database table needs a CRUD screen or that every queue should be operated in the same way. Instead, the software author uses Backlit's vocabulary to describe the appropriate interface.

That definition can live alongside the software itself and evolve with it. When the software changes, its operational interface can change with it.

## Backlit provides a common interface vocabulary

Software should not need to implement a separate Web and Mobile frontend simply to expose an operational interface.

Backlit provides a vocabulary of interface primitives such as pages, tables, forms, fields, filters, actions, navigation, layouts, charts, and other components.

Software uses those primitives to specify its interface. Backlit clients implement the primitives for their respective platforms.

A package can therefore specify a paginated jobs table once without implementing that table separately in React for Web and again for Mobile.

The interface definition remains consistent while each Backlit client is responsible for implementing an appropriate experience for its platform.

## The application remains the source of truth

Backlit exists to expose an application's operational interface, not to become another place where the application has to be reconstructed.

The database remains the application's database. Business logic remains application code. Authentication and authorization remain part of the application. Actions execute against the application's capabilities.

Backlit adds an interface layer to software that already exists.

## Abstraction should remove work without taking away control

Backlit deliberately abstracts frontend implementation for interfaces that fit its vocabulary.

That abstraction should not become a cage.

Developers should be able to choose how deeply they adopt Backlit. They may embed it directly into an existing backend, create a separate Backlit application within the same larger codebase, extend the frontend with React and Backlit's design system, or replace individual SDUI pages with bespoke React implementations.

The common path should require dramatically less frontend work without making uncommon requirements impossible.
