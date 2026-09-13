# Newsletter demo

The app uses Backlit for its screens and Supabase PostgreSQL for its data.

## Run locally

Set `DATABASE_URL` in `.env`. From the repository root, run:

```sh
pnpm --filter @backlit/newsletter-demo dev:all
```

Open [the newsletter app](http://127.0.0.1:5176).

The UI runs on port 5176. Vite forwards `/api` requests to the Hono host on port 3012. Both servers listen on the local machine only. Editor authentication has
not been added yet.

The first screen is Subscribers. It supports search, status filters, pagination,
and an Add subscriber form. The form accepts pending, active, or unsubscribed
status and defaults to pending. Adding a subscriber does not send email.

The [Newsletters screen](http://127.0.0.1:5176/newsletters/list) supports status
segments, search, pagination, and forms to create and edit drafts. All statuses
are shown by default. The current segments are All and Draft. Drafts contain a subject,
preview text, and Markdown body. All three can be empty while work is incomplete.
Saving a draft does not send email.

The body editor uses a host React Email template for its live preview. It reads
the current subject, preview text, and Markdown body from the form. The rendered
email appears in a sandboxed frame. Preview text is the hidden email preheader.

The email uses React Email's [Barebone text-only template](https://github.com/resend/react-email/blob/canary/apps/demo/emails/01-Barebone/text-only.tsx),
with its theme and fonts. The account, social, and unsubscribe links and postal
address are template placeholders. They must be configured before email delivery.

## Checks

```sh
pnpm --filter @backlit/newsletter-demo typecheck
pnpm --filter @backlit/newsletter-demo build
pnpm --filter @backlit/newsletter-demo test:db
```

Database tests use the development database in `.env`. They create temporary
subscribers and remove them when the tests finish.

See [the approved schema](docs/approved-schema.md) for the current decisions and
migration command. The other discovery documents are not an approved plan.
