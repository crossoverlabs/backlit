# Control plane brief

Status: thesis under test. Nothing in this file is a settled decision unless the "Decisions" section
lists it.

## Goal

Build a hosted control plane that governs the internal apps of a company. The control plane is a
separate product with its own value and its own sales argument. Backlit is its first integrated
client and a distribution channel.

## Order of work (decided)

1. Launch Backlit. Measure adoption.
2. Build the control plane at the same time. Do not let it delay the launch.

## Decisions by Virk

- The control plane is a standalone product. It must sell without Backlit.
- The control plane does not store customer domain data. Customer apps keep their data in their
  existing systems (databases, Stripe, CRM).
- The control plane does not run background queues or workers as a service for customers. The
  control plane can have its own internal scheduler and queue, for example for webhook delivery and
  health checks.
- We build our own identity provider. We do not use WorkOS or Clerk behind the control plane. The
  research must show how much work this is.

## Proposed offering

1. **Identity.** The control plane is the identity provider for the internal apps of a company.
2. **Permissions.** An admin adds users and gives each user a role in an app. A role grants
   permissions. The app reads the roles and permissions from the control plane.
3. **Audit logs.** Apps send audit events to the control plane. Admins read them in the governance
   dashboard.
4. **SSO (later).** The customer registers the SSO credentials (Okta, Entra, Google) in the control
   plane. Apps never receive these secrets.
5. **Hosting (optional).** App hosting only. No database, no workers.

## Scope expansion ideas

These are ideas from Virk. They are not in the first version.

- **Employee onboarding and offboarding.** When the control plane has the list of people and the
  list of apps, onboarding is a natural step: "new employee → role X in apps A, B, and C".
  Offboarding removes all access in one step.
- **Events for workflow tools.** The control plane sends events such as `user.created`,
  `role.assigned`, and `user.removed` as webhooks. n8n, Zapier, or a custom service receives them
  and does the work. The control plane does not become a workflow engine.
- **App health.** The control plane shows whether each app is up. The smallest version is "last
  seen", from the tokens and audit events that apps already send. Active health checks use the
  internal scheduler.

Risk: when onboarding exists, customers will ask for access removal in other tools (Google
Workspace, GitHub, Slack). Each connector is a separate integration to maintain.

## Findings from the first discussion

These are proposals and risks. They are not decisions.

### What Backlit gives the control plane

- **Distribution.** Teams that build with Backlit find the control plane first. This is the main
  value.
- **Lower integration cost.** A Backlit app publishes its permission catalogue (resources and
  actions) and sends action-level audit events automatically. This saves work for the developer.
  It does not protect against competitors, because any app can do the same through a good SDK.

Consequence: the integration surface for non-Backlit apps (identity, permission manifest, audit
events, health) is part of the product and needs a design from day one. Backlit is the reference
implementation. Analog: Laravel Forge is a separate product that also works for PHP apps built
without Laravel, and the framework brings it users.

### Market

Two identity markets exist:

| Market | Who logs in | Typical products |
|---|---|---|
| Customer identity (CIAM) | The customers of a product | Auth0, Clerk, Firebase Auth, Supabase Auth, Cognito, Logto, Ory |
| Workforce identity | Employees who use company tools | Okta, Microsoft Entra, Google Workspace, Keycloak, Authentik |

Internal apps are workforce identity. Most companies already have Okta, Entra, or Google
Workspace. For internal tools, teams usually use one of these:

1. "Sign in with Google", limited to the company domain.
2. SAML or OIDC SSO to the company identity provider (Retool puts this in a paid tier).
3. An identity-aware proxy in front of the app: Cloudflare Access, Tailscale, Pomerium,
   oauth2-proxy. The app has no login code.

Consequence: the control plane identity provider is mostly a broker to the identity provider that
the company already has. It also needs a simple login (magic link, or password with MFA) for small
teams without one. It does not need full CIAM (public sign-up, many social logins, account recovery
at consumer scale).

Open-source identity providers (unverified, from general knowledge):

- **Keycloak** (Red Hat, Java): enterprises, banks, governments. Central SSO, AD and LDAP
  connection, regulated teams that cannot use SaaS. Known to be difficult to operate.
- **Authentik** (Python): homelab users and small companies. Workforce SSO and a proxy in front of
  apps.
- **Zitadel** (Go): B2B SaaS products that need one organization per customer.
- **Ory** (Go): separate components (Kratos, Hydra, Keto). Teams that build their own login UI.
- **Logto** (TypeScript): an Auth0 alternative for startups.

Competitors of the standalone control plane, by feature:

| Feature | Category | Products |
|---|---|---|
| Identity and SSO for internal apps | Workforce identity, identity-aware proxy | Okta, Cloudflare Access, Tailscale, Pomerium |
| Roles and permissions for any app | Authorization as a service | Permit.io, Oso, WorkOS FGA |
| Onboarding and offboarding | Identity governance, joiner-mover-leaver | Okta Workflows, Rippling, JumpCloud, BetterCloud, Lumos, ConductorOne |
| Events to workflow tools | Workflow automation | Okta Workflows, Zapier, n8n |
| App health | Uptime monitoring | Better Stack, Checkly, UptimeRobot |

Identity-aware proxies protect internal apps without code changes, and some are free. They do not
give roles per app, permissions per action, or action-level audit.

### Business

- Hosting alone is a commodity (Vercel, Fly, Railway). Governance is what companies pay for.
  Retool, Appsmith, Budibase, and Metabase put SSO, granular permissions, and audit logs in paid
  tiers.
- Proposal: the control plane must also govern apps that are deployed anywhere, including self-hosted
  apps. Hosting is an extra option.
- Hosted apps must connect to customer databases, which are often in a private VPC. This needs static
  egress IPs, SSH tunnels, or private networking. Retool had to build all of these.
- Proposal: charge per user, not per app. A price per app stops teams from building more apps.

### Risks to "simple cloud with low traffic"

1. **The control plane stores data.** Users, roles, permissions, and audit logs need a database.
   Audit volume grows with every action in every app. Audit logs can contain PII. Buyers will ask
   for SOC 2, retention settings, and possibly data residency.
2. **Availability.** If apps ask the control plane about each request, an outage stops all
   customer apps. Proposal: the control plane issues signed tokens that contain roles and
   permissions. Apps verify tokens and cache the policy locally. Apps buffer audit events and send
   them asynchronously.
3. **Secret custody.** Hosted apps need database credentials and API keys. We become the custodian
   of customer production credentials.
4. **No workers in hosting.** Some apps need background work (the newsletter demo has a worker). The
   hosting offer must state this limit.
5. **Two products.** The control plane and Backlit compete for the same time. The control plane
   scope depends on the standalone sales argument, not on "a small cloud for Backlit".

### Login (proposal)

Hosted login on the control plane. The app redirects to the control plane with OIDC authorization
code and PKCE. The app does not have its own login form that sends credentials to us.

Reasons:

1. Apps never see credentials. An embedded form uses the Resource Owner Password grant, and
   OAuth 2.1 removes it.
2. SSO needs a redirect to the upstream identity provider anyway. With hosted login, adding SSO does
   not change the apps.
3. One session for all apps of an organization.
4. Passkeys are bound to one domain. One login domain lets one passkey work for all apps.
5. Only one system handles credentials, MFA, and brute-force protection. This makes the
   compliance scope smaller.

Costs and answers:

- Branding: support a custom domain (`login.acme.com`) and a theme.
- The redirect: internal-tool users already use it with Google Workspace and Okta.

Local development and self-hosted mode: a local identity provider in Backlit core shows a login page
inside the app. The cloud provider redirects to the control plane. The app code does not change.

### Work in Backlit core before launch (proposal)

These extension points let the control plane be an adapter, not a fork. They connect to roadmap
items 1 (Login) and 5 (Audit log machinery) in `docs/roadmap.md`.

1. Identity as a provider contract. Local default and cloud (OIDC) provider.
2. Apps publish a permission manifest from their resources and actions.
3. Audit as a sink contract. Local default and control plane sink.
4. The permission set is in the token, so the permission-aware cache (`docs/roadmap.md`) stays a
   local operation.

## Questions for the next discussion

1. What is the standalone sales argument? Write the positioning without the word "Backlit". Test it
   against identity-aware proxies, authorization services, and identity governance products.
2. How much work is our own identity provider? Include OIDC provider, sessions, passwords, MFA,
   passkeys, email verification, account recovery, brute-force protection, SSO (SAML and OIDC
   upstreams), and SCIM directory sync. Use external evidence: the size and history of Ory,
   Zitadel, Keycloak, Authentik, and Logto. Scope it as a workforce broker, not full CIAM.
3. What does the SDK and protocol for non-Backlit apps contain (identity, permission manifest, audit
   events, health)?
4. What does SOC 2 need for an identity and audit service, and what does it cost for a small team?
5. How do we store audit logs: volume per app, retention, export, PII handling?
6. Do buyers of internal tools accept a cloud control plane, or do they need it self-hosted?
7. Is there demand? Which evidence shows that teams pay for governance of internal apps, and not
   only for the builder?
8. What is the minimum control plane that a first customer pays for?
