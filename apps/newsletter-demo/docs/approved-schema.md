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

The import, verification HTTP routes, editor authentication, and email flows are
not implemented.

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
