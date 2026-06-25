CREATE TABLE "seed_state" (
	"resource" text PRIMARY KEY NOT NULL,
	"seeded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "seed_state" ENABLE ROW LEVEL SECURITY;
