ALTER TABLE "registrations" ADD COLUMN "warmup_paid_at" timestamp;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "main_paid_at" timestamp;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "side_paid_at" timestamp;--> statement-breakpoint
-- Players already marked as paid have paid for every tournament they're in
UPDATE "registrations" SET
	"warmup_paid_at" = CASE WHEN "warmup_tournament" THEN "paid_at" END,
	"main_paid_at" = CASE WHEN "main_tournament" THEN "paid_at" END,
	"side_paid_at" = CASE WHEN "side_tournament" THEN "paid_at" END
WHERE "paid_at" IS NOT NULL;
