-- Supabase Queues is the pgmq extension. The Dashboard runs the same statements
-- when a person enables Queues and creates a queue. They are in a migration so
-- that each database gets the queues together with the tables.
--
-- The extension makes the `pgmq` schema. The queues are not exposed through
-- PostgREST: the server and the worker call `pgmq.send` and `pgmq.read` over the
-- Postgres connection.
CREATE EXTENSION IF NOT EXISTS pgmq;--> statement-breakpoint

-- One message for each batch of 100 deliveries of a send.
SELECT pgmq.create('newsletter_send');--> statement-breakpoint

-- The events that the simulator makes, each with a delay. The worker gives them
-- to the same ingest service as the events of the Resend webhook.
SELECT pgmq.create('provider_events');
