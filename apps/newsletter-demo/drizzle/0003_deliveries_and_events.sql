CREATE TYPE "public"."bounce_type" AS ENUM('hard', 'soft');--> statement-breakpoint
CREATE TYPE "public"."delivery_event_type" AS ENUM('sent', 'delivered', 'delayed', 'bounced', 'complained', 'opened', 'clicked', 'failed', 'unsubscribed');--> statement-breakpoint
CREATE TYPE "public"."delivery_provider" AS ENUM('resend', 'simulator');--> statement-breakpoint
CREATE TYPE "public"."delivery_status" AS ENUM('queued', 'sent', 'delivered', 'bounced', 'complained', 'failed');--> statement-breakpoint
CREATE TYPE "public"."subscriber_source" AS ENUM('form', 'manual');--> statement-breakpoint
ALTER TYPE "public"."newsletter_status" ADD VALUE 'sending';--> statement-breakpoint
ALTER TYPE "public"."newsletter_status" ADD VALUE 'sent';--> statement-breakpoint
ALTER TYPE "public"."subscriber_status" ADD VALUE 'bounced';--> statement-breakpoint
ALTER TYPE "public"."subscriber_status" ADD VALUE 'complained';--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"newsletter_id" uuid NOT NULL,
	"subscriber_id" uuid NOT NULL,
	"email" "citext" NOT NULL,
	"provider" "delivery_provider" NOT NULL,
	"provider_message_id" text,
	"status" "delivery_status" DEFAULT 'queued' NOT NULL,
	"bounce_type" "bounce_type",
	"error" text,
	"sent_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"bounced_at" timestamp with time zone,
	"complained_at" timestamp with time zone,
	"first_opened_at" timestamp with time zone,
	"first_clicked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deliveries_providerMessageId_unique" UNIQUE("provider_message_id"),
	CONSTRAINT "deliveries_newsletter_id_subscriber_id_unique" UNIQUE("newsletter_id","subscriber_id")
);
--> statement-breakpoint
CREATE TABLE "delivery_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"delivery_id" uuid NOT NULL,
	"type" "delivery_event_type" NOT NULL,
	"url" text,
	"provider_event_id" text,
	"occurred_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delivery_events_providerEventId_unique" UNIQUE("provider_event_id")
);
--> statement-breakpoint
ALTER TABLE "newsletters" ADD COLUMN "recipient_count" integer;--> statement-breakpoint
ALTER TABLE "newsletters" ADD COLUMN "sending_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "newsletters" ADD COLUMN "sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "subscribers" ADD COLUMN "source" "subscriber_source" DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_newsletter_id_newsletters_id_fk" FOREIGN KEY ("newsletter_id") REFERENCES "public"."newsletters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_subscriber_id_subscribers_id_fk" FOREIGN KEY ("subscriber_id") REFERENCES "public"."subscribers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_events" ADD CONSTRAINT "delivery_events_delivery_id_deliveries_id_fk" FOREIGN KEY ("delivery_id") REFERENCES "public"."deliveries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "deliveries_newsletter_id_status_idx" ON "deliveries" USING btree ("newsletter_id","status");--> statement-breakpoint
CREATE INDEX "deliveries_subscriber_id_idx" ON "deliveries" USING btree ("subscriber_id");--> statement-breakpoint
CREATE INDEX "delivery_events_delivery_id_idx" ON "delivery_events" USING btree ("delivery_id");