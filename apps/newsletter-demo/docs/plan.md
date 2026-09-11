# Plan

The [north star](./north-star.md) sets the goal. The [gap log](./gap-log.md) records
the Backlit affordances the demo needs. This document records the scope, the data
model, the Supabase pipeline, the stat definitions, the seed, and the interface.

## Scope

| Module      | What it must do                                                                                                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard   | Headline stats for the last thirty days with a delta, list health, subscriber growth with send markers, acquisition sources, last issue card, recent issues.                        |
| Subscribers | The list. Search, filter, tag, import from CSV, export to CSV, unsubscribe, resubscribe. A subscriber page with quick stats and a delivery timeline.                                |
| Issues      | Drafts, scheduled, and sent issues. Write in Markdown with a rendered preview. Test send. Review and send now or schedule. Live send progress. A report for every sent issue.        |
| Suppression | Addresses that never receive mail again: hard bounces, complaints, manual entries. Read and manual add only.                                                                        |
| Settings    | The publication: name, from name, from address, reply-to, sending domain. Tags. Plain CRUD.                                                                                          |

Out of scope: more than one publication, paid tiers, sequences and automation, A/B
subject tests, web archive pages, comments, referrals, and multi-editor roles.

## Enums

Each enum is one value object in `src/enums/`, as in the CRM demo. The Drizzle schema,
the Zod schemas, and the Backlit resources import the same object.

| Enum              | Values                                                                              |
| ----------------- | ----------------------------------------------------------------------------------- |
| subscriber_status | pending, active, unsubscribed, bounced, complained                                  |
| subscriber_source | website, import, referral, manual, api                                              |
| suppression_cause | hard_bounce, complaint, manual                                                      |
| import_status     | uploaded, processing, done, failed                                                  |
| issue_status      | draft, scheduled, queued, sending, sent, paused                                     |
| send_kind         | test, live                                                                          |
| send_status       | queued, sending, sent, paused, failed                                               |
| provider          | resend, simulated                                                                   |
| delivery_status   | queued, sent, delivered, delayed, bounced, complained, failed                       |
| bounce_kind       | hard, soft                                                                          |
| event_kind        | sent, delivered, delayed, bounced, complained, opened, clicked, unsubscribed, failed |
| engagement        | new, engaged, cooling, cold                                                         |

The issue status follows Buttondown: draft, scheduled, queued (about to send), sending
(in flight), sent, paused. The engagement value is computed, not stored.

## PostgreSQL

Conventions follow the CRM demo: UUID primary keys, `timestamptz` for all times,
`citext` for email, `created_at` and `updated_at` on every table, `pg_trgm` on search
columns. The tables live in the `public` schema. The queue lives in the `pgmq` schema
that Supabase owns.

| Table           | Columns                                                                                                                                                                                                                                                                                | Indexes                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| publication     | id, name, from_name, from_email, reply_to, domain, timestamps. One row.                                                                                                                                                                                                                 |                                                                                 |
| editors         | id (the Supabase Auth user id), name, email, timestamps                                                                                                                                                                                                                                 | email unique                                                                    |
| tags            | id, name, tone, timestamps                                                                                                                                                                                                                                                              | name unique                                                                     |
| subscribers     | id, email, name, status, source, source_detail, subscribed_at, unsubscribed_at, unsubscribe_reason, last_opened_at, last_clicked_at, import_id, timestamps                                                                                                                              | email unique; status; source; subscribed_at; last_opened_at; trgm on email, name |
| subscriber_tags | subscriber_id, tag_id                                                                                                                                                                                                                                                                   | composite PK                                                                    |
| suppressions    | id, email, cause, note, subscriber_id, created_by, created_at                                                                                                                                                                                                                           | email unique                                                                    |
| imports         | id, file_path, file_name, status, rows_total, rows_added, rows_existing, rows_rejected, error, created_by, timestamps                                                                                                                                                                    | created_at                                                                      |
| issues          | id, number, subject, preview_text, body_markdown, body_html, status, audience_tag_id, scheduled_at, sent_at, recipients_count, created_by, timestamps                                                                                                                                    | number unique; status; sent_at                                                  |
| issue_links     | id, issue_id, url, position, clicks_count, unique_clicks_count                                                                                                                                                                                                                          | (issue_id, position)                                                            |
| sends           | id, issue_id, kind, status, recipients_total, batches_total, batches_done, sent_count, failed_count, retries_count, queued_at, started_at, finished_at, paused_at, created_by                                                                                                              | issue_id                                                                        |
| deliveries      | id, send_id, issue_id, subscriber_id, email, provider, provider_message_id, status, bounce_kind, sent_at, delivered_at, first_opened_at, first_clicked_at, opens_count, clicks_count, unsubscribed_at                                                                                     | (send_id, status); (issue_id, subscriber_id) unique; subscriber_id; provider_message_id |
| events          | id, delivery_id, issue_id, subscriber_id, kind, occurred_at, link_id, data                                                                                                                                                                                                               | (issue_id, kind, occurred_at); (delivery_id, occurred_at); (subscriber_id, occurred_at) |

Rules:

- `audience_tag_id` null means every active subscriber.
- `body_html` is rendered from `body_markdown` at send time and frozen. A sent issue
  never changes.
- A delivery is one issue to one subscriber. Its counters are written by the worker
  and the webhook. The report reads deliveries, not events, for every count. Events
  feed the timelines and the opens-by-hour curve.
- A hard bounce or a complaint inserts a suppression and sets the subscriber status.
  The send action skips every suppressed address.
- `subscribed_at` and `unsubscribed_at` drive the growth series. A bounced subscriber
  leaves the active count on the bounce date.

## Supabase

| Service        | Use                                                                                                                                                        |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Postgres       | Every table above. Drizzle over the session pooler, as in the CRM demo.                                                                                    |
| Auth           | The editor signs in with email and password on the sign-in page. The Backlit middleware verifies the session and puts the editor on the request context.   |
| Queues         | The `send_batches` queue. One message per batch of one hundred recipients.                                                                                 |
| Cron           | `send-worker` every five seconds. `engagement-simulator` every five seconds. `scheduled-issues` every minute.                                              |
| Edge Functions | `send-worker`, `engagement-simulator`, `resend-webhook`, `unsubscribe`.                                                                                    |
| Storage        | The `imports` bucket holds every uploaded CSV.                                                                                                             |
| Realtime       | The browser subscribes to the `sends` row of the open issue. Each change refreshes the progress zone.                                                       |

The demo runs against the local Supabase stack in development and against a hosted
project on demo day. Both give the same extensions.

### The send

1. The editor confirms the review page. The `send` action runs in one transaction. It
   renders `body_html`, extracts the links into `issue_links`, selects the audience
   minus suppressions, inserts one queued delivery per recipient, inserts the send row
   with `batches_total`, and calls `pgmq.send_batch('send_batches', ...)` with one
   message per hundred deliveries. The message is `{ send_id, batch_no, delivery_ids }`.
   The issue becomes `queued`. The action redirects to the issue page.
2. Cron calls the `send-worker` Edge Function every five seconds. The worker reads up
   to ten messages with a visibility timeout of sixty seconds. For each message it
   loads the deliveries and picks the provider: Resend for a test send or the `team`
   tag, the simulator for everyone else. Resend gets one batch call of at most one
   hundred emails with an idempotency key. The simulator writes the same `sent` rows
   in place. The worker sets the deliveries to `sent`, increments `batches_done` and
   `sent_count`, and deletes the message.
3. A failed batch stays in the queue and reappears after the visibility timeout. On the
   fourth read the worker archives the message, sets its deliveries to `failed`, and
   increments `retries_count` and `failed_count`.
4. When `batches_done` equals `batches_total` the send is `sent`, the issue is `sent`
   with `sent_at`, and the recipients count is frozen.
5. Pause sets the send to `paused`. The worker skips messages of a paused send and
   extends their visibility timeout. Resume clears the flag.

Twelve thousand recipients are one hundred and twenty five batches. Ten batches every
five seconds is about one minute for the full send. Resend allows ten requests per
second, so the worker stays under the limit.

The `scheduled-issues` job moves every issue with `status = scheduled` and
`scheduled_at <= now()` through the same `send` path.

### Delivery events

- The `resend-webhook` Edge Function verifies the signature and maps each Resend event
  to one event row and one delivery update. `email.delivered` sets `delivered_at`.
  `email.bounced` sets the status, the bounce kind from the Resend bounce type, and for
  a hard bounce the suppression and the subscriber status. `email.complained` does the
  same with the complaint cause. `email.opened` and `email.clicked` set the first
  timestamps and increment the counters. A click also increments the link counters.
- The simulator writes the same rows for the simulated deliveries. It works from a
  plan per delivery, drawn at send time from the benchmark rates in the north star.
  Delivered events land inside the batch. Engagement lands on a compressed clock: most
  opens and clicks in the first ten minutes, the rest over two days, so the report is
  alive during the demo. The seeded past issues use the real two-day curve.
- The `unsubscribe` Edge Function serves the link in every email and answers the
  `List-Unsubscribe-Post` request. The link carries a signed token for the delivery.
  The function writes the event, sets `unsubscribed_at` on the delivery and the
  subscriber, and shows a confirmation page.

### Import

The import form posts the file to a host route outside Backlit, because Backlit has no
file upload yet. The route stores the file in the `imports` bucket, inserts the import
row, and redirects to the imports list. The host parses the file with `csv-parse`,
validates each row, skips existing emails and suppressed emails, inserts the rest with
`source = import`, and writes the counts on the import row.

## Stats

Every rate uses delivered as the base, except delivery rate and bounce rate, which use
recipients. The report shows counts and rates together.

| Stat                     | Definition                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| Delivery rate            | delivered / recipients                                                                       |
| Bounce rate              | bounced / recipients, split into hard and soft                                               |
| Open rate                | deliveries with `first_opened_at` / delivered                                                |
| Click rate               | deliveries with `first_clicked_at` / delivered                                               |
| Click-to-open rate       | deliveries with `first_clicked_at` / deliveries with `first_opened_at`                       |
| Unsubscribe rate         | deliveries with `unsubscribed_at` / delivered                                                |
| Complaint rate           | complained / delivered                                                                       |
| Publication average      | The mean of a rate over the last twenty sent issues                                          |
| Last issue rank          | The position of the last issue by open rate among the last ten sent issues                   |
| Active subscribers       | Subscribers with `status = active` on a date, from `subscribed_at` and `unsubscribed_at`     |
| Net change               | New active subscribers minus unsubscribed and bounced, over the window                       |
| List health              | Bounce rate and complaint rate over the window against the thresholds two percent and 0.1 percent |
| Engagement               | new: subscribed under thirty days ago with no delivery. engaged: opened in the last thirty days. cooling: opened in the last ninety days. cold: none of these. |
| Opens by hour            | Count of `opened` events per hour since `sent_at`, for the first forty-eight hours           |
| Top links                | `issue_links` by `unique_clicks_count`, with click rate as unique clicks / delivered          |

The dashboard window is the last thirty days. Every delta compares it with the thirty
days before. The window is fixed in the first pass. A period filter is second pass.

## Drizzle, repositories, and services

The layering follows the CRM demo. Only repositories import Drizzle. A resolver gets
repositories and services from `src/container.ts`.

| Repository             | Tables                                          |
| ---------------------- | ----------------------------------------------- |
| PublicationRepository  | publication, editors                            |
| TagsRepository         | tags, subscriber_tags                           |
| SubscribersRepository  | subscribers, search by email and name           |
| SuppressionsRepository | suppressions                                    |
| ImportsRepository      | imports                                         |
| IssuesRepository       | issues, issue_links                             |
| SendsRepository        | sends, the queue calls                          |
| DeliveriesRepository   | deliveries, events                              |

| Service            | Operations and rules                                                                                                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SubscriberService  | subscribe, unsubscribe with a reason, resubscribe. Resubscribe refuses a suppressed address. Tag and untag.                                                                                                |
| ImportService      | store, parse, validate, insert, count.                                                                                                                                                                     |
| IssueService       | create, update a draft, duplicate, archive. A sent issue refuses every update.                                                                                                                             |
| RenderService      | Markdown to email HTML with the publication template, the unsubscribe link, and link extraction.                                                                                                           |
| SendService        | testSend, send, schedule, unschedule, pause, resume. Send builds the audience, the deliveries, and the queue messages in one transaction.                                                                   |
| EventService       | applyProviderEvent for the webhook and the simulator. One code path for both providers.                                                                                                                    |
| StatsService       | Dashboard window stats, growth series, sources, issue report, publication averages, engagement per subscriber.                                                                                             |

The Edge Functions share the SQL of `EventService` and `SendService` through plain SQL
functions in a migration, so the worker and the host do not drift.

## Seed

The seed writes with `generate_series` in SQL, not with one faker call per row, because
of the volume.

| Data        | Volume                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| Subscribers | 12,480 active, 1,900 unsubscribed, 310 bounced, 22 complained, 40 pending. Sources weighted to website.       |
| Tags        | team, early-access, postgres, sponsors, and four more                                                        |
| Issues      | 40 sent, one per week over nine months, two drafts, one scheduled for tomorrow                               |
| Deliveries  | One per active subscriber at the send date, about 450,000                                                    |
| Events      | Drawn from the benchmark rates: open rate 38 to 43 percent, click rate 2 to 4.5 percent, unsubscribe 0.2 to 0.5 percent, bounce 0.8 to 1.8 percent, complaint under 0.1 percent. About 700,000 rows. |
| Growth      | Subscribed dates spread so the growth chart climbs, with a step after three named issues                     |

The last sent issue must rank third of ten so the dashboard card has a story.

## Interface

Shell: sidebar with Dashboard, Issues, Subscribers, Suppression, Imports, and a
Settings group. The editor and sign out in the header.

| Screen           | Interactions                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard        | Four headline stats with a delta and a sparkline. One list-health stat with a tone from the thresholds. Growth line chart with send markers. Acquisition sources bar list. Last issue card with the rank, delivered, open, click, and unsubscribe rates. Recent issues list with open and click rates inline. Every tile links to the filtered list behind it.                              |
| Issues           | One list with sections Drafts, Scheduled, Sent. A draft row shows subject, preview text, and "edited two hours ago". A scheduled row shows the date and the audience count. A sent row shows the date, recipients, open rate, click rate, and unsubscribes. Row actions: edit, duplicate, unschedule, archive. Page action: New issue.                                                        |
| Compose          | Subject, preview text, audience picker with the recipient count, Markdown editor beside the rendered preview. Save draft. Send test to the editor's inbox. Continue to review.                                                                                                                                                                                                             |
| Review           | The audience count, the from address, the subject, the preview text, and the rendered email. Send now with the count in the button label and a confirmation. Schedule with a date and time picker.                                                                                                                                                                                       |
| Issue, sending   | The issue header with the status badge. A progress zone: sent of total, batches done of total, retries, failures, and elapsed time. The zone refreshes on every Realtime change of the send row. Pause and resume.                                                                                                                                                                       |
| Issue, sent      | Tabs: Overview, Links, Recipients. Overview: the funnel stats against the publication average, bounce split, complaints, unsubscribes, opens by hour. Links: the top links table with unique clicks and click rate. Recipients: a subscriber list filtered by event: opened, clicked, bounced, unsubscribed.                                                                              |
| Subscribers      | Table: email and name with initials, status badge, source, tags, subscribed relative, opens in thirty days, last opened, engagement. Filters: status, source, tag, engagement. Search. Row actions: unsubscribe, resubscribe, tag. Page actions: Import, Export.                                                                                                                             |
| Subscriber       | Header with initials, email, status badge. Quick stats: received, opened, open rate, clicks. Datalist: source, subscribed, tags, last opened, last clicked. Timeline of every delivery grouped by issue with its events. Actions: unsubscribe, resubscribe, add tag, suppress.                                                                                                              |
| Suppression      | Table: email, cause, note, added, added by. Add manually with a confirmation. No delete.                                                                                                                                                                                                                                                                                                  |
| Imports          | List: file name, status, counts, added by, date. New import with a file picker.                                                                                                                                                                                                                                                                                                             |
| Settings         | Publication form. Tags CRUD.                                                                                                                                                                                                                                                                                                                                                              |

## Layout

```
apps/newsletter-demo/
  docs/
  drizzle/
  supabase/
    config.toml
    functions/
      send-worker/
      engagement-simulator/
      resend-webhook/
      unsubscribe/
    migrations/        queue, cron jobs, shared SQL functions
  src/
    enums/
    db/schema/
    db/seed/
    repositories/
    services/
    resources/
    client/            the sign-in page and the Realtime subscription
    auth/              session verification with Supabase Auth
    middleware/
    container.ts
    app.ts
    server.ts
  tests/journeys/
```

The host files start from the CRM demo. The journey tests in `tests/journeys/` run the
six journeys of the north star against the seeded database.
