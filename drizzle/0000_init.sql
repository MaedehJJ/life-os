CREATE TYPE "public"."area_role" AS ENUM('push', 'steady', 'project');--> statement-breakpoint
CREATE TYPE "public"."goal_period" AS ENUM('day', 'week', 'month', 'year');--> statement-breakpoint
CREATE TYPE "public"."goal_type" AS ENUM('count', 'range', 'milestone', 'boolean', 'money');--> statement-breakpoint
CREATE TABLE "area" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text,
	"colour" text NOT NULL,
	"role" "area_role" NOT NULL,
	"role_label" text NOT NULL,
	"score_now" integer NOT NULL,
	"score_target" integer NOT NULL,
	"looks_like" text DEFAULT '' NOT NULL,
	"goal" text DEFAULT '' NOT NULL,
	"done_when" text DEFAULT '' NOT NULL,
	"targets" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"nice_to_have" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_digest" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"day" date NOT NULL,
	"summary_md" text NOT NULL,
	"newsletters" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"thread_refs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"area_id" integer NOT NULL,
	"key" text,
	"title" text NOT NULL,
	"type" "goal_type" NOT NULL,
	"period" "goal_period" NOT NULL,
	"target_min" real,
	"target_max" real,
	"unit" text,
	"due_date" date,
	"nice_to_have" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "habit" (
	"id" serial PRIMARY KEY NOT NULL,
	"area_id" integer NOT NULL,
	"title" text NOT NULL,
	"schedule" text,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "household" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"area_id" integer,
	"title" text NOT NULL,
	"year" integer NOT NULL,
	"quarter" integer,
	"month" integer,
	"day" date,
	"gate" boolean DEFAULT false NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"done_at" timestamp with time zone,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "log" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"goal_id" integer NOT NULL,
	"day" date NOT NULL,
	"value" real DEFAULT 1 NOT NULL,
	"meta" jsonb,
	"note" text,
	"client_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "log_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
CREATE TABLE "month_actual" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"year" integer NOT NULL,
	"month" integer NOT NULL,
	"total" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "month_plan" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"year" integer NOT NULL,
	"month" integer NOT NULL,
	"name" text NOT NULL,
	"quarter" integer NOT NULL,
	"gym_target" integer NOT NULL,
	"video_target" integer NOT NULL,
	"buffer" integer NOT NULL,
	"invested" integer NOT NULL,
	"travel" integer NOT NULL,
	"japan" integer NOT NULL,
	"how" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"period_type" text NOT NULL,
	"day" date NOT NULL,
	"notes" text,
	"wheel_scores" jsonb
);
--> statement-breakpoint
CREATE TABLE "schedule_block" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"weekday" integer NOT NULL,
	"start" real NOT NULL,
	"end" real NOT NULL,
	"label" text NOT NULL,
	"category" text NOT NULL,
	"goal_key" text
);
--> statement-breakpoint
CREATE TABLE "season" (
	"id" serial PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"quarter" integer NOT NULL,
	"name" text NOT NULL,
	"theme" text NOT NULL,
	"months" text NOT NULL,
	"colour" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"area_id" integer,
	"title" text NOT NULL,
	"due" date,
	"done" boolean DEFAULT false NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"source_url" text,
	"source_ref" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_source_ref_unique" UNIQUE("source_ref")
);
--> statement-breakpoint
CREATE TABLE "trip" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"title" text NOT NULL,
	"country" text,
	"year" integer NOT NULL,
	"month" integer NOT NULL,
	"est_cost" integer,
	"actual_cost" integer,
	"leave_days" real,
	"status" text DEFAULT 'planned' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_user" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"clerk_id" text,
	"email" text,
	"name" text NOT NULL,
	"household_id" integer NOT NULL,
	"timezone" text DEFAULT 'Europe/Amsterdam' NOT NULL,
	"vision" jsonb,
	CONSTRAINT "app_user_slug_unique" UNIQUE("slug"),
	CONSTRAINT "app_user_clerk_id_unique" UNIQUE("clerk_id"),
	CONSTRAINT "app_user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "area" ADD CONSTRAINT "area_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_digest" ADD CONSTRAINT "email_digest_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal" ADD CONSTRAINT "goal_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal" ADD CONSTRAINT "goal_area_id_area_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."area"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "habit" ADD CONSTRAINT "habit_area_id_area_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."area"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_area_id_area_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."area"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "log" ADD CONSTRAINT "log_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "log" ADD CONSTRAINT "log_goal_id_goal_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "month_actual" ADD CONSTRAINT "month_actual_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "month_plan" ADD CONSTRAINT "month_plan_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_block" ADD CONSTRAINT "schedule_block_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_area_id_area_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."area"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip" ADD CONSTRAINT "trip_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "area_user_key" ON "area" USING btree ("user_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "email_digest_user_day" ON "email_digest" USING btree ("user_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "goal_user_key" ON "goal" USING btree ("user_id","key");--> statement-breakpoint
CREATE INDEX "log_user_day" ON "log" USING btree ("user_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "month_actual_hh_ym" ON "month_actual" USING btree ("household_id","year","month");--> statement-breakpoint
CREATE UNIQUE INDEX "month_plan_hh_ym" ON "month_plan" USING btree ("household_id","year","month");--> statement-breakpoint
CREATE UNIQUE INDEX "season_year_q" ON "season" USING btree ("year","quarter");