CREATE TABLE "body_measure" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"day" date NOT NULL,
	"weight_kg" real,
	"waist_cm" real
);
--> statement-breakpoint
CREATE TABLE "food_entry" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"day" date NOT NULL,
	"meal" text NOT NULL,
	"note" text,
	"photo" text,
	"thumb" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"kcal" integer,
	"protein_g" real,
	"carbs_g" real,
	"fat_g" real,
	"items" jsonb,
	"confidence" text,
	"ai_note" text,
	"estimated_at" timestamp with time zone,
	"client_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "food_entry_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
ALTER TABLE "body_measure" ADD CONSTRAINT "body_measure_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_entry" ADD CONSTRAINT "food_entry_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "body_measure_user_day" ON "body_measure" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "food_user_day" ON "food_entry" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "food_status" ON "food_entry" USING btree ("status");