CREATE TABLE "area_score" (
	"id" serial PRIMARY KEY NOT NULL,
	"area_id" integer NOT NULL,
	"day" date NOT NULL,
	"score" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budget" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"pot" text NOT NULL,
	"title" text NOT NULL,
	"amount" integer NOT NULL,
	"from" date NOT NULL,
	"to" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "money_entry" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"pot" text NOT NULL,
	"day" date NOT NULL,
	"amount" integer NOT NULL,
	"note" text,
	"created_by" integer
);
--> statement-breakpoint
CREATE TABLE "radar_entry" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"day" date NOT NULL,
	"tool" text NOT NULL,
	"verdict" text NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "roadmap_item" (
	"id" serial PRIMARY KEY NOT NULL,
	"sprint_id" integer NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"hours" real,
	"url" text,
	"done" boolean DEFAULT false NOT NULL,
	"done_at" timestamp with time zone,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roadmap_sprint" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"key" text NOT NULL,
	"order" integer NOT NULL,
	"tier" integer NOT NULL,
	"tier_name" text NOT NULL,
	"title" text NOT NULL,
	"goal" text DEFAULT '' NOT NULL,
	"project" jsonb,
	"article" jsonb,
	"project_hours" real DEFAULT 8 NOT NULL,
	"article_hours" real DEFAULT 3 NOT NULL,
	"project_done" boolean DEFAULT false NOT NULL,
	"project_url" text,
	"article_done" boolean DEFAULT false NOT NULL,
	"article_url" text,
	"parked" boolean DEFAULT false NOT NULL,
	"note" text,
	"study_hours_override" real
);
--> statement-breakpoint
ALTER TABLE "goal" ADD COLUMN "log_kind" text;--> statement-breakpoint
ALTER TABLE "goal" ADD COLUMN "tap_value" real;--> statement-breakpoint
ALTER TABLE "review" ADD COLUMN "data" jsonb;--> statement-breakpoint
ALTER TABLE "review" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "app_user" ADD COLUMN "settings" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "area_score" ADD CONSTRAINT "area_score_area_id_area_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."area"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget" ADD CONSTRAINT "budget_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "money_entry" ADD CONSTRAINT "money_entry_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "money_entry" ADD CONSTRAINT "money_entry_created_by_app_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_entry" ADD CONSTRAINT "radar_entry_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_item" ADD CONSTRAINT "roadmap_item_sprint_id_roadmap_sprint_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."roadmap_sprint"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_sprint" ADD CONSTRAINT "roadmap_sprint_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "area_score_area_day" ON "area_score" USING btree ("area_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "budget_hh_pot_from" ON "budget" USING btree ("household_id","pot","from");--> statement-breakpoint
CREATE UNIQUE INDEX "roadmap_item_sprint_key" ON "roadmap_item" USING btree ("sprint_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "roadmap_sprint_user_key" ON "roadmap_sprint" USING btree ("user_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "review_user_period_day" ON "review" USING btree ("user_id","period_type","day");