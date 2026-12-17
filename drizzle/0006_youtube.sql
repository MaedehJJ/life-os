CREATE TABLE "video" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"stage" text DEFAULT 'idea' NOT NULL,
	"kind" text,
	"note" text,
	"url" text,
	"published_on" date,
	"log_id" integer,
	"client_id" text,
	"stage_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "video_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
ALTER TABLE "video" ADD CONSTRAINT "video_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video" ADD CONSTRAINT "video_log_id_log_id_fk" FOREIGN KEY ("log_id") REFERENCES "public"."log"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "video_user" ON "video" USING btree ("user_id");