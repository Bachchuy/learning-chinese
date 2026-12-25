ALTER TABLE "card_states" ADD COLUMN "learning_steps" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "review_logs" ADD COLUMN "request_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "review_logs_user_request_idx" ON "review_logs" USING btree ("user_id","request_id");--> statement-breakpoint
CREATE INDEX "review_logs_user_date_idx" ON "review_logs" USING btree ("user_id","reviewed_at");