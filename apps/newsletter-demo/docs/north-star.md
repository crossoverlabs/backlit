# North star

The newsletter demo is one publication with one editor. The publication is Query Plan,
a weekly newsletter about databases and backend engineering. It has about twelve
thousand active subscribers and forty sent issues.

The demo shows Backlit and Supabase together, end to end. Supabase supplies Postgres,
Auth, Queues, Cron, Edge Functions, Storage, and Realtime. Backlit supplies every
screen.

## The one goal

The editor runs one send day in the app. Every screen in that day is Backlit
resources. The demo has no custom frontend code.

The one exception is the sign-in page. It is a plain React page outside the shell on
purpose. It signs the editor in with Supabase Auth and sets the session the middleware
reads on every request.

## What the demo is not

The demo is not a drip campaign tool. It has no sequences, no triggers, no funnels,
and no automation. The unit of work is the issue. An issue is written once, sent once,
and reported once.

## The day

The day is six journeys. Each journey is an acceptance test that runs against the
seeded database. A Backlit change that breaks one journey fails the test.

1. The editor signs in and reads the dashboard. The dashboard shows the last thirty
   days against the thirty days before: active subscribers, new subscribers, average
   open rate, average click rate, and list health. A growth chart has a marker on each
   send date. The last issue is ranked against the ten before it.
2. The editor imports a CSV of new subscribers. The import reports how many rows were
   added, how many were already present, and how many were rejected. The new
   subscribers appear in the list with the import as their source.
3. The editor writes an issue in Markdown, sees the rendered email beside the text,
   sets the subject and preview text, picks the audience, and sends a test to their own
   inbox through Resend.
4. The editor reviews the send. The review page states the audience count, the from
   address, the subject, and the preview text. The editor confirms. The send is queued
   in a Supabase Queue and the issue page shows the progress live until every batch
   is done.
5. Delivery events arrive from the provider through an Edge Function. The issue report
   shows delivered, opened, clicked, bounced, complained, and unsubscribed, each
   against the publication average. The editor opens the top links and the list of
   subscribers who clicked.
6. The editor opens one subscriber who bounced. The subscriber page shows the status,
   the quick stats, and a timeline of every delivery and its events. The editor
   resubscribes a soft bounce and confirms a hard bounce stays suppressed.

## The send

The full audience does not receive real email. Two paths share one pipeline:

- The test send and the `team` segment go to Resend. The Resend webhook writes the
  events.
- The rest of the audience goes to a simulated provider inside the same worker. The
  simulator writes the same delivery and event rows with realistic timing and rates.

The interface reads only the delivery and event tables. It cannot tell the two paths
apart. The [plan](./plan.md) records the pipeline.

## Journey status

No journey has run yet.

| Journey | Result  |
| ------- | ------- |
| 1       | not run |
| 2       | not run |
| 3       | not run |
| 4       | not run |
| 5       | not run |
| 6       | not run |
