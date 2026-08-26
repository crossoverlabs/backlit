# Backlit Product Principles

These principles are constraints for product decisions. They should survive individual releases, features, frameworks, and changes in the market.

## 1. The application remains the source of truth

**Why:** Backlit exists to expose capabilities that already belong to an application. It should not require developers to reconstruct those capabilities inside another application platform.

**This means:** Business logic remains in application code. Data remains in the application's data layer. Existing authentication and authorization can be reused. Backlit actions can call existing services, models, and domain logic directly.

**This does not mean:** Backlit must physically run inside the same process as the primary application. A team may create a separate Backlit application within the same larger codebase and share relevant domain packages.

## 2. Software owns its interface definition

**Why:** The author of a piece of software understands how that software should be operated better than Backlit can infer it.

**This means:** Software explicitly describes its Backlit interface using Backlit primitives. A queue package may specify a paginated table, columns, filters, detail views, and row actions. A payments package may specify entirely different pages and workflows.

Backlit does not reduce every domain to automatically generated CRUD.

**This does not mean:** Software implements each frontend itself. It describes the interface using the Backlit vocabulary; Backlit clients implement that vocabulary.

## 3. Full code ownership

**Why:** Backlit should remove frontend work without moving an application's operational definition into a proprietary builder or remote workspace.

**This means:** Backlit definitions live with the developer's software. They can be versioned in Git, reviewed through existing workflows, and inspected or modified directly by developers and coding agents.

**This does not mean:** Backlit can never provide visual development or hosted conveniences. Those experiences must not take ownership of the underlying application away from the developer.

## 4. Run on your infrastructure

**Why:** Using Backlit should not require moving application execution onto Backlit infrastructure.

**This means:** Developers choose where their applications run. Business actions execute against their own software and infrastructure. Backlit fits existing deployment models rather than requiring a new hosted runtime.

**This does not mean:** Backlit can never offer hosted products. Hosted services may make Backlit easier to use, but Backlit infrastructure must not be mandatory for application execution.

## 5. Bring your own AI

**Why:** Developers already have coding agents that understand and operate on their codebases. Backlit should make those agents more effective rather than create another mandatory AI environment.

**This means:** Backlit should work naturally with Claude Code, Codex, Cursor, and future equivalents. Its APIs, docs, and conventions should be legible to coding agents. Developers can use AI subscriptions they already pay for. Backlit remains fully usable without AI.

**This does not mean:** Backlit can never provide AI-powered conveniences. Proprietary Backlit AI simply cannot become the required way to build Backlit applications.

## 6. Work with the existing stack

**Why:** Wanting an operational interface should not force a developer to replace their framework, ORM, authentication system, or application architecture.

**This means:** Backlit remains fundamentally independent of framework and data-access choices. First-class starters can make popular stacks dramatically easier without defining the core model.

**This does not mean:** Every stack must receive the same level of first-party tooling.

## 7. The protocol is client-independent

**Why:** Software should describe its operational interface once rather than implement the same interface separately for every frontend platform.

**This means:** Software describes interfaces using Backlit primitives. Backlit protocol JSON carries those definitions. Web, Mobile, and future clients implement those primitives for their platforms.

**This does not mean:** Every client must render an interface identically. Each client may adapt a primitive to its platform while preserving the interface definition and behavior.

## 8. Backlit should compose software

**Why:** Real applications are collections of application code, framework capabilities, and third-party packages.

**This means:** Each piece of software can contribute interface definitions to the overall Backlit application. A Backlit application can become the composition of interfaces contributed by dependencies and domain code.

**This does not mean:** Every dependency needs native Backlit support. Application developers can create their own definitions around software that does not provide them.

## 9. Progressive control

**Why:** An abstraction is valuable only while it matches the interface being built.

**This means:** Developers can progressively move beyond standard SDUI primitives when necessary:

1. Use standard Backlit definitions.
2. Extend interfaces with custom React components and Backlit's design system.
3. Override individual SDUI pages with bespoke React code.
4. Structure Backlit as a separate application when architectural boundaries demand it.

**This does not mean:** Backlit should optimize every workflow for bespoke frontend development. The standard path remains the easiest path for interfaces that fit Backlit's vocabulary.
