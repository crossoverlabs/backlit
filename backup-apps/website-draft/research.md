# Backlit website research

This file records product evidence, market findings, claim status, contradictions, and
open research work. It supports website decisions. It is not public copy.

## Research scope

The research answers these questions:

- What product is Backlit taking to market?
- Which visitor paths need separate arguments?
- Which alternatives affect the visitor's decision?
- Which claims need proof or a clear boundary?
- Which current website statements conflict with the launch plan?

## Product sources

| Source | Use |
| --- | --- |
| `01-core-thesis.md` | Long-term product belief and UI ownership model. |
| `02-product-principles.md` | Product constraints for ownership, infrastructure, AI, and protocol clients. |
| `03-product-model.md` | SDK, protocol, client, contributor, and deployment concepts. |
| `04-positioning.md` | Initial market argument and alternative categories. |
| `05-current-offering.md` | Earlier launch and pricing hypotheses. Some values are superseded. |
| `06-proof.md` | Initial claim-to-proof plan. Most proof items are planned. |
| `docs/architecture.md` | Current technical model and package boundaries. |
| `docs/glossary.md` | Accepted technical terms. |
| `docs/roadmap.md` | Current implementation and release planning context. |
| Author discovery, 2026-08-24 | Launch website timing, visitor paths, clients, integrations, licensing, and prices. |

## Market sources

These sources explain alternative product models. They do not define Backlit's voice.

| Source | Relevant finding |
| --- | --- |
| [Retool pricing](https://retool.com/pricing) | Retool provides cloud and self-hosted plans. Its pricing distinguishes builders and internal users. It also includes AI credits and separate agent billing. |
| [Appsmith installation documentation](https://docs.appsmith.com/getting-started/setup/instance-configuration) | Appsmith is an external application platform that can be self-hosted and configured as its own runtime. |
| [Refine](https://refine.dev/) | Refine produces React applications that customers can download and self-host. It is an adjacent frontend choice, not a direct Backlit peer. |
| [React-admin documentation](https://marmelab.com/react-admin/Readme.html) | React-admin is a React frontend framework that connects to backends through data providers. It is an adjacent implementation choice, not a direct Backlit peer. |

## Alternative families

### External internal-tools platforms

These products give teams a separate environment for building and operating internal
software. They can reduce frontend work. They can also introduce a separate runtime,
application model, permission model, development environment, or pricing surface.

This is the main alternative family for the Internal Tools page.

### Separate frontend implementation

A team can build a React frontend manually or use a coding agent to generate it. This
gives complete frontend control. It also creates frontend implementation that the team
must own and maintain.

This is the main alternative family for the Admin Panels page.

### Frontend admin libraries

React-admin, Refine, and similar libraries reduce frontend work. They remain frontend
architectures and often connect to an application through APIs or provider layers.

These are adjacent choices. The website can use them to clarify architecture, but it
must not present them as equal product categories.

## Working distinction

Backlit lets application and package code define an operational UI. Backlit
represents the definition through a protocol and renders it with its clients.

The main distinction is the ownership and location of the Backlit definition, not
self-hosting by itself.

Code ownership, self-hosting, infrastructure control, and use of existing coding agents
remain important buyer benefits. A property does not need to be unique to deserve clear
website copy.

## Claim and proof ledger

| Claim | Status | Support | Confidence | Visitor relevance | Boundary |
| --- | --- | --- | --- | --- | --- |
| Backlit supports embedded admin panels and standalone internal tools through one UI model. | Launch commitment | Author discovery and product model. | High | Explains the complete product and the two visitor paths. | Do not imply that both paths have the same setup. |
| The TypeScript SDK works with Node.js, Bun, and Cloudflare Workers. | Launch commitment | Author correction, 2026-08-24. | High | Prevents framework and scaffold choices from reading as runtime limits. | Keep runtime support separate from host integrations and starter choices. |
| Backlit has first-class AdonisJS and NestJS integrations. | Launch commitment | Author discovery. | High | Gives the primary audience a direct adoption path. | The public pages do not need package-level documentation. |
| The AdonisJS integration is deep and can use ecosystem packages that contribute pages and actions. | Launch commitment | Author discovery and core thesis. | High | Supports the strongest framework story. | Show concrete proof before making exact package claims. |
| A standalone app uses Hono, Drizzle, and Better Auth. | Launch commitment | Author discovery. | High | Makes the Internal Tools path concrete. | Scaffold choices can expand later. |
| Backlit provides connectors for databases, APIs, and files. | Launch commitment | Author discovery. | High | Supports the multi-source Internal Tools argument. | Example connector names are provisional until the launch list is complete. |
| Web is available at launch. | Launch commitment | Author discovery and current repository. | High | Sets the available client expectation. | None. |
| Mobile is coming after launch. | Post-launch direction | Author discovery and product principles. | High | Shows the multi-client direction. | Never present it as available at launch. |
| MCP is coming after launch. | Post-launch direction | Author discovery. | High | Shows the non-Web direction. | The marketing site does not need to document the MCP mechanism. |
| Customers own their code and control production infrastructure. | Launch commitment | Author discovery and product principles. | High | Reduces ownership and lock-in concerns. | Do not claim that no alternative can provide these properties. |
| Developers can add custom React extensions and replace a complete page with React. | Launch commitment | Author approval, 2026-08-24. | High | Answers the concern that the protocol abstraction can become a limit. | Architecture copy must not become extension documentation. |
| Local development is free and production deployment requires a license. | Launch commitment | Author discovery. | High | Explains when payment starts. | Legal and technical enforcement details belong outside the marketing argument. |
| The Core plan is $25 per month, billed yearly, for one application. | Launch commitment | Author discovery. | High | Supports the production purchase decision. | Plan name is provisional. |
| The Advanced plan is $125 per month, billed yearly, for one application. | Launch commitment | Author discovery. | High | Supports teams that need organizational and security features. | Plan name and complete feature boundary are open. |
| Packages can bring their own Backlit pages and actions. | Launch commitment | Author discovery and product model. | High | Supports the ecosystem and long-term product distinction. | Do not list a package as available without proof. |
| Backlit composes pages and actions from application code and installed software into one operational application. | Launch commitment | Author approval, core thesis, and product model. | High | Establishes the operating-system model as an architectural result. | The homepage hero states `The operating system for your back office` (author approval, 2026-08-25). Product and architecture pages must still explain the composition mechanism and must not present Backlit as an external runtime. |
| The homepage positions Backlit as `The operating system for your back office`. | Launch commitment | Author-written hero, approved 2026-08-25. | High | Sets the site-wide category frame and the module story. | The claim is a positioning frame, not a runtime claim. Pages that explain architecture must show the composition mechanism. |
| Backlit ships ready-made first-party modules for support, feedback, newsletters, and feature flags. | Launch commitment | Author confirmation, 2026-08-25. | High | Makes the operating-system claim concrete in the hero and the Ecosystem page. | Each named module must exist at launch. Do not add module names to public copy without author confirmation. |

The package-composition model is a new paradigm that Backlit must introduce. Do not
frame it as an answer to a question that visitors already know to ask.

Progressive frontend control is the first expected architecture objection. Backlit
abstracts frontend implementation, so the page must state the cost and the React escape
hatches immediately after it proves the standard path.

## Resolved contradictions

### Current implementation versus launch website

The website will become public only at launch. Current implementation status does not
limit a firm launch commitment. Repository evidence can still test whether a technical
claim has a sound mechanism.

### Mobile availability

The current draft presents Web and Mobile together as available clients. Web is the
launch client. Mobile is a post-launch direction. Rewrite all availability claims.

### One site-wide `another app` claim

The current positioning uses `Build internal tools without building another app` as the
main promise. This is true for an embedded admin panel. It is not true for a standalone
internal tool. Restrict the claim to the Admin Panels path.

### One site-wide `your app is the platform` claim

This message is strong for the embedded path. It does not explain a standalone tool
that connects to several sources. Restrict it to the Admin Panels path or an embedded
architecture section.

### Old pricing model

The draft uses $99 per project per year and $299 per year for unlimited projects. This
model is superseded.

Both launch plans cover one production application:

- $25 per month, billed yearly, for the core plan.
- $125 per month, billed yearly, for the advanced plan.

Feature depth, not application quantity, separates the plans.

### Ecosystem scope

The current Ecosystem page focuses on packages that contribute pages and actions. The launch
story also includes host integrations and data connectors. The page must keep all three
types separate. The public name for packages that provide pages and actions is `module`
(author decision, 2026-08-25).

### Vocabulary: internal tool becomes internal app

The site-wide term is `internal app`, not `internal tool` (author decision, 2026-08-25).
The term `internal-tools platform` remains valid for the external alternative category.

### Operating-system claim scope

Earlier guidance kept the operating-system model away from public copy until the
composition mechanism was explained. The author replaced this guidance on 2026-08-25.
The homepage hero now states `The operating system for your back office`. The remaining
boundary: do not present Backlit as an external runtime, and explain the composition
mechanism on the pages that own architecture claims.

## Open research and proof work

- Select launch demos and give each demo one proof job.
- Select the exact connector examples that the public site will show.
- Collect one complete AdonisJS installation and application example.
- Collect one complete NestJS installation and application example.
- Collect one standalone internal tool example that uses more than one data source.
- Decide which architecture diagrams are needed for the embedded and standalone paths.
- Define the final pricing plan names and feature matrix before the Pricing page draft.
- Review direct external-platform alternatives when the Internal Tools page brief starts.
