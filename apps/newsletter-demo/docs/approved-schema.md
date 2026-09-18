# Approved schema

This document records the decisions approved on 12 September 2026. The other
documents in this directory are initial discovery, not an approved implementation
plan. Use this document where the discovery notes differ.

## Scope

The app uses Drizzle with Supabase PostgreSQL. It serves one newsletter. There are
no workspaces, publication records, or tenant identifiers. Settings apply to the
whole app. Resend will be a separate integration for sending email.

## Subscribers

| Column            | Type              | Rule                                                                       |
| ----------------- | ----------------- | -------------------------------------------------------------------------- |
| `id`              | UUID              | Primary key. Generate a random UUID by default.                            |
| `email`           | citext            | Required and unique. Compare without case sensitivity.                     |
| `name`            | text              | Optional.                                                                  |
| `status`          | subscriber_status | Required. Values: `pending`, `active`, `unsubscribed`. Default: `pending`. |
| `subscribed_at`   | timestamptz       | Null until active.                                                         |
| `unsubscribed_at` | timestamptz       | Null until unsubscribed.                                                   |
| `created_at`      | timestamptz       | Required. Default: current time.                                           |
| `updated_at`      | timestamptz       | Required. Default: current time. Set on each update.                       |

New signups require email confirmation. Imports use the selected status and send
no email. An active import uses the supplied subscription date, or the import time
if no date is supplied. Imported pending subscribers receive a confirmation email
only when the editor sends one from the UI.

`subscriberStatus` is a value object, using the CRM demo's `defineEnum` pattern.
It supplies the name, values, options, labels, and value checks. The Drizzle enum
reads its name and values from this object.

## Email verification tokens

| Column           | Type        | Rule                                                                                 |
| ---------------- | ----------- | ------------------------------------------------------------------------------------ |
| `id`             | UUID        | Primary key. Generate a random UUID by default.                                      |
| `subscriber_id`  | UUID        | Required. References `subscribers.id`. Delete tokens when the subscriber is deleted. |
| `token_hash`     | text        | Required and unique. Store the SHA-256 hash of a random token.                       |
| `expires_at`     | timestamptz | Required. Set to 24 hours after token creation.                                      |
| `used_at`        | timestamptz | Null until confirmation.                                                             |
| `invalidated_at` | timestamptz | Null until invalidation.                                                             |
| `created_at`     | timestamptz | Required. Default: current time.                                                     |

Index `subscriber_id` to find previous tokens for a subscriber.

Creating a token invalidates previous unused tokens in the same transaction.
Confirmation consumes the token and activates the subscriber in one transaction.
Set `subscribed_at` to the confirmation time. Expired, used, or invalidated tokens
cannot change subscriber data.

## Implementation status

The Drizzle schema defines the tables, defaults, indexes, and foreign key.
Drizzle sets `updated_at` on updates. Direct SQL updates must set it explicitly.
The initial migration enables `citext` before creating the subscribers table.

`EmailVerificationService` creates tokens, invalidates previous unused tokens, and
confirms pending subscriptions. It returns the raw token once and stores only its
hash. Token creation does not send email.

Token creation and confirmation lock the subscriber row. Concurrent requests
cannot leave two valid tokens or confirm one token twice. Neither operation
activates an already unsubscribed subscriber.

The local Backlit app has a subscriber list with search, status filters, and
pagination. Its Add subscriber form accepts pending, active, or unsubscribed
status and defaults to pending. An active entry sets `subscribed_at` to the
creation time. An unsubscribed entry sets `unsubscribed_at` to the creation time.
Adding a subscriber sends no email. Duplicate email addresses are rejected
without changing the existing subscriber.

The public signup, the confirmation email, the confirm route, and the
unsubscribe routes are implemented. See "Public routes", "Unsubscribe links",
and "Email templates" below. The import, editor authentication, and the send of
a newsletter are not implemented.

## Newsletter drafts

`newsletters` stores drafts. Its columns are:

| Column          | Type              | Rule                                                           |
| --------------- | ----------------- | -------------------------------------------------------------- |
| `id`            | UUID              | Primary key. Generate a random UUID by default.                |
| `subject`       | text              | Required. Default: empty string.                               |
| `preview_text`  | text              | Required. Default: empty string.                               |
| `body_markdown` | text              | Required. Default: empty string. Preserve Markdown whitespace. |
| `status`        | newsletter_status | Required. Default: `draft`.                                    |
| `created_at`    | timestamptz       | Required. Default: current time.                               |
| `updated_at`    | timestamptz       | Required. Default: current time. Set on each update.           |

`newsletterStatus` is a value object. Its only current value is `draft`. Sending
and scheduling states will be defined when those features are added.

The Newsletters screen supports status segments, search, pagination, creation, and editing. Drafts can
be incomplete. An empty subject appears as “Untitled draft” in the list. Saving
a new draft opens its edit form. Saving changes updates that same draft. Neither
action sends email or creates verification tokens.

`NewslettersRepository` provides general `list`, `find`, `create`, and `update`
methods. Reads do not assume a status. The Newsletters screen uses Backlit's
segments block, with options from `newsletterStatus`. All shows every newsletter;
selecting a status passes that filter to the repository. Search remains available
with either selection. `NewsletterService` creates drafts and limits draft edits to records
whose status is still `draft`. The update query checks that status during the
write.

## Planned: send, delivery, and report

These decisions were approved on 17 September 2026. A subsection is not
implemented unless it says that it is.

### Features

The first set lets one newsletter go from draft to sent:

1. Settings for the newsletter name, the from address, and the postal address.
2. A public signup, a confirmation email, and a confirm route. The editor can
   send a confirmation email to a pending subscriber.
3. An unsubscribe link in each email, and a public unsubscribe route.
4. A test send of a draft to one address.
5. A send with a review step. The editor confirms the audience count, the from
   address, and the subject.
6. One delivery record for each recipient, and the send progress on the
   newsletter page.
7. Seed data.

The second set shows the result of a send:

8. Provider events: delivered, bounced, complained, opened, and clicked.
9. A newsletter report with totals, rates, and top links.
10. Suppression of addresses that bounce or complain.
11. A subscriber page with the status, the statistics, and a timeline of
    deliveries and events.

CSV import, scheduling, the dashboard, editor authentication, and tags are
deferred. The audience of a send is all active subscribers.

### Settings

`settings` has one row. There is no publication record.

| Column                 | Type        | Rule                                                            |
| ---------------------- | ----------- | --------------------------------------------------------------- |
| `id`                   | integer     | Primary key. Default: 1. A check constraint permits only 1.     |
| `newsletter_name`      | text        | Required before a send.                                         |
| `from_name`            | text        | Required before a send.                                         |
| `from_email`           | citext      | Required before a send. Resend must have a verified domain.     |
| `reply_to_email`       | citext      | Optional.                                                       |
| `postal_address`       | text        | Required before a send.                                         |
| `team_emails`          | citext[]    | The addresses that receive real email. Default: empty list.     |
| `confirmation_subject` | text        | Null until saved. The app then uses the default subject.        |
| `confirmation_body`    | text        | Markdown. Null until saved. The app then uses the default body. |
| `created_at`           | timestamptz | Required. Default: current time.                                |
| `updated_at`           | timestamptz | Required. Default: current time. Set on each save.              |

The email template will read these values. The app will reject a send while a
required value is absent.

The table, `SettingsRepository`, and the settings pages are implemented.

Settings is an area of the app ([[0185]]). The editor opens it from the brand
menu and returns with the back row of the sidebar. The area has one page for
each kind of setting: Newsletter, Sender, Team addresses, and Confirmation
email. Each page is one resource with one `edit` view and one `update` action.

The Confirmation email page has the subject and the Markdown body of the
confirmation email. The editor can write `{{newsletter_name}}` and
`{{confirm_url}}` in the two values. A save is rejected when the body does not
contain `{{confirm_url}}`, because a subscriber cannot confirm without the link.
The page shows the default text until the first save.

Each page saves only its own columns. The first save of any page creates the
row. Thus the database permits null in each column that a send requires, and the
form of the page makes the value required. The Team addresses page uses a
repeater. A save removes repeated team addresses and ignores their case.

### Subscriber changes

`subscriber_status` gets two values: `bounced` and `complained`. A hard bounce
sets `bounced`. A complaint sets `complained`. A soft bounce does not change the
status. A send selects only `active` subscribers, thus these two values are the
suppression. There is no suppressions table.

`source` is a new required column of type `subscriber_source`. Its values are
`form` and `manual`. The public signup sets `form`. The Add subscriber form sets
`manual`. The import will add `import`.

### Newsletter changes

`newsletter_status` has the values `draft`, `sending`, and `sent`. A newsletter
that is not a draft is read-only.

| Column               | Type        | Rule                                            |
| -------------------- | ----------- | ----------------------------------------------- |
| `recipient_count`    | integer     | Null until the editor confirms the send.        |
| `sending_started_at` | timestamptz | Null until the editor confirms the send.        |
| `sent_at`            | timestamptz | Null until no delivery has the status `queued`. |

### Deliveries

`deliveries` has one row for each recipient of each newsletter.

| Column                | Type              | Rule                                                                                                   |
| --------------------- | ----------------- | ------------------------------------------------------------------------------------------------------ |
| `id`                  | UUID              | Primary key. Generate a random UUID by default.                                                        |
| `newsletter_id`       | UUID              | Required. References `newsletters.id`.                                                                 |
| `subscriber_id`       | UUID              | Required. References `subscribers.id`.                                                                 |
| `email`               | citext            | Required. A copy of the subscriber address at send time.                                               |
| `provider`            | delivery_provider | Required. Values: `resend`, `simulator`.                                                               |
| `provider_message_id` | text              | Unique. Null until the provider accepts the email.                                                     |
| `status`              | delivery_status   | Required. Values: `queued`, `sent`, `delivered`, `bounced`, `complained`, `failed`. Default: `queued`. |
| `bounce_type`         | bounce_type       | Values: `hard`, `soft`. Null unless the delivery bounced.                                              |
| `error`               | text              | Null unless the delivery failed.                                                                       |
| `sent_at`             | timestamptz       | Null until sent.                                                                                       |
| `delivered_at`        | timestamptz       | Null until delivered.                                                                                  |
| `bounced_at`          | timestamptz       | Null until bounced.                                                                                    |
| `complained_at`       | timestamptz       | Null until complained.                                                                                 |
| `first_opened_at`     | timestamptz       | Null until the first open.                                                                             |
| `first_clicked_at`    | timestamptz       | Null until the first click.                                                                            |
| `created_at`          | timestamptz       | Required. Default: current time.                                                                       |

The pair `newsletter_id` and `subscriber_id` is unique. The report counts the
timestamp columns. It does not read `delivery_events` for totals.

### Delivery events

`delivery_events` is append-only.

| Column              | Type                | Rule                                                                                                                      |
| ------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `id`                | UUID                | Primary key. Generate a random UUID by default.                                                                           |
| `delivery_id`       | UUID                | Required. References `deliveries.id`.                                                                                     |
| `type`              | delivery_event_type | Required. Values: `sent`, `delivered`, `delayed`, `bounced`, `complained`, `opened`, `clicked`, `failed`, `unsubscribed`. |
| `url`               | text                | The clicked link. Null unless the type is `clicked`.                                                                      |
| `provider_event_id` | text                | Unique. Null for an event that the app writes.                                                                            |
| `occurred_at`       | timestamptz         | Required. The time that the provider reports.                                                                             |
| `created_at`        | timestamptz         | Required. Default: current time.                                                                                          |

A provider can deliver one event more than one time. The unique
`provider_event_id` makes a repeated event a no-op. The top links of a newsletter
are the `clicked` events grouped by `url`.

### Providers

Resend tracks opens and clicks and reports them through its webhook. The app
does not rewrite links and has no tracking route.

A send uses two providers:

- A recipient whose address is in `settings.team_emails` gets real email through
  Resend. The Resend webhook reports the events.
- All other recipients go to the simulator. The simulator sends no email. It
  builds events in the shape of the Resend webhook and puts them on a queue,
  each with a delay.

One ingest service accepts the events of the two providers. It writes
`delivery_events`, updates `deliveries`, and sets the subscriber status for a
hard bounce or a complaint. The interface reads only these tables.

### Send

The confirm action does these steps in one transaction:

1. Set the newsletter status to `sending` and set `sending_started_at`.
2. Insert one `queued` delivery for each active subscriber.
3. Set `recipient_count`.
4. Put one message on the send queue for each batch of 100 deliveries.

The worker sets the status to `sent` and sets `sent_at` when no delivery of the
newsletter has the status `queued`.

A test send goes directly to Resend with a `test` tag. It writes no delivery.
The webhook ignores events that have this tag.

### Worker

Supabase runs the jobs. No worker process runs on the app host.

- Supabase Queues holds two queues: `newsletter_send` for send batches, and
  `provider_events` for simulated events.
- The worker is a Supabase Edge Function in `supabase/functions/`. Supabase Cron
  calls it at a fixed interval.
- The function reads messages, does the work, and deletes each completed
  message. A message that fails stays in the queue for a retry.
- The function imports the email template and the ingest service from the app
  source. There is one copy of each.
- An Edge Function has a CPU limit of 2 seconds for each call. The worker
  renders the email one time for each batch and sets the unsubscribe link for
  each recipient in the rendered text.

### Public routes

These are plain Hono routes. They are not Backlit resources.

| Route                      | Function                                                   |
| -------------------------- | ---------------------------------------------------------- |
| `POST /subscribe`          | Add a pending subscriber and send the confirmation email.  |
| `GET /confirm/:token`      | Confirm a subscription. Return an HTML result page.        |
| `GET /unsubscribe/:token`  | Show the unsubscribe page.                                 |
| `POST /unsubscribe/:token` | Unsubscribe. Also serves the one-click unsubscribe header. |
| `POST /webhooks/resend`    | Verify the signature and ingest the event.                 |

The first four routes are implemented in `src/public_routes.ts`. The webhook
route is not implemented.

- `POST /subscribe` accepts a JSON body and the body of an HTML form. A JSON
  request gets a JSON response, and a form gets an HTML page. An email that is
  not valid gets status 422.
- Each valid address gets the same response. A new address becomes a pending
  subscriber with the source `form`. A pending address gets a new email. An
  address with a different status gets nothing. Thus the signup does not show
  which addresses are subscribed.
- If the email cannot go out, the response stays the same, and the server
  writes the error to its console. The editor can use the "Send confirmation"
  action of a pending subscriber. The action opens a confirmation dialog first.
- `GET /unsubscribe/:token` changes nothing, because mail scanners open each
  link of an email. The page has a form that sends the `POST` request.
- The routes have no rate limit and no CORS headers. This is acceptable for a
  local demo only.

### Unsubscribe links

An unsubscribe token contains the subscriber ID and the newsletter ID, signed
with an HMAC. There is no token table. Each email sets the `List-Unsubscribe`
and `List-Unsubscribe-Post` headers. The unsubscribe route sets the subscriber
status and writes an `unsubscribed` event for the delivery. Thus the report has
an unsubscribe count for each newsletter.

`UnsubscribeTokenService` is implemented. A token is the two IDs in base64url, a
`.`, and the HMAC-SHA256 of them with `APP_SECRET`. A token does not expire,
because a link in an old email must continue to work. A change of `APP_SECRET`
makes each sent link not valid.

The unsubscribe route sets the status of a `pending` or an `active` subscriber.
A `bounced` or a `complained` status stays, because it is the suppression of the
address. The route does not write the `unsubscribed` event yet. That comes with
the deliveries of the send.

### Email templates

The templates are React Email files in `src/shared/emails/templates`. No email
and no preview renders them at run time, because the Tailwind compiler is slow,
and an Edge Function has a CPU limit of 2 seconds.

- `pnpm emails:build` renders each template one time, with a placeholder such
  as `%%BODY%%` in each prop. It writes the HTML, with Tailwind inlined, to
  `src/shared/emails/generated/shells.ts`. This file is committed. Run the
  command after each change to a template.
- `compose.ts` fills the placeholders in one pass. It escapes each value, and it
  renders the Markdown body with the React Email `Markdown` component. This is
  the only render at run time.
- The server, the email preview in the browser, and the Edge Function call the
  same compose functions. Thus the preview shows the HTML that is sent.
- `src/shared` has its own `tsconfig.json`. Its files have no JSX, apart from
  the templates, and they use no Node API and no DOM API.
- `tests/email_shells.spec.ts` fails when `shells.ts` does not agree with the
  templates.

The email preview is one component for each Markdown field of the app. It reads
the address of its view ([[0189]]) and draws the confirmation layout on the
Confirmation email page, and the newsletter layout in each other location. The
views give the newsletter name and the postal address to the preview as the
`emailValues` initial value of the form.

### Rates

- Open rate: deliveries with `first_opened_at`, divided by delivered.
- Click rate: deliveries with `first_clicked_at`, divided by delivered.
- Bounce rate: bounced, divided by sent.

### Seed data

A `db:seed` script writes subscribers, sent newsletters, deliveries, and events
with `generate_series`. The subscriber count and the newsletter count are
arguments. The default counts are small.

### Environment

`RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `APP_SECRET`, and `PUBLIC_URL`. The
Resend webhook needs a public URL. Local development uses a tunnel.

The app does not start without `DATABASE_URL`, `RESEND_API_KEY`, `APP_SECRET`,
and `PUBLIC_URL`. `APP_SECRET` is our secret, not a value from Resend. It signs
the unsubscribe tokens. `PUBLIC_URL` is the start of each link in an email, with
no `/` at the end. `.env.example` has a comment for each variable.

### Known limits

- The send progress does not refresh by itself. Gap 4 (live zone refresh) is
  deferred. The editor reloads the page.
- A newsletter does not keep a copy of the from address.
- The app does not keep the raw webhook payload.
- A hard bounce suppresses only an address that has a subscriber row.

## Apply the migration

Copy `.env.example` to `.env` in `apps/newsletter-demo`. Set `DATABASE_URL` to the
Supabase development database connection string. Use a direct connection or the
session pooler. The `.env` file is ignored by Git.

From the repository root, run:

```sh
pnpm --filter @backlit/newsletter-demo db:migrate
```

The command applies pending migration files and records them in the database.
It closes the connection when it finishes. It stops if `DATABASE_URL` is absent.

## Check verification behavior

Use the development database configured in `.env`:

```sh
pnpm --filter @backlit/newsletter-demo test:db
```

The tests create temporary subscribers with unique `example.invalid` addresses.
Each test removes its subscriber and tokens when it finishes. The checks cover
token replacement, expiry, confirmation, repeated requests, unsubscribed
subscribers, and concurrent requests. They send no email.
