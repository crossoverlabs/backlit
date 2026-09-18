CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"newsletter_name" text NOT NULL,
	"from_name" text NOT NULL,
	"from_email" "citext" NOT NULL,
	"reply_to_email" "citext",
	"postal_address" text,
	"team_emails" "citext"[] DEFAULT '{}'::citext[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_single_row" CHECK ("settings"."id" = 1)
);
