CREATE TABLE "hobby" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '✨' NOT NULL,
	"colour" text DEFAULT '#e3a72f' NOT NULL,
	"cluster" text,
	"status" text DEFAULT 'someday' NOT NULL,
	"why" text,
	"first_step" text,
	"needs" text,
	"tries" integer DEFAULT 3 NOT NULL,
	"lesson" text,
	"sort" integer DEFAULT 0 NOT NULL,
	"status_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hobby_session" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"hobby_id" integer NOT NULL,
	"day" date NOT NULL,
	"minutes" integer NOT NULL,
	"joy" integer NOT NULL,
	"note" text,
	"client_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hobby_session_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
ALTER TABLE "hobby" ADD CONSTRAINT "hobby_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hobby_session" ADD CONSTRAINT "hobby_session_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hobby_session" ADD CONSTRAINT "hobby_session_hobby_id_hobby_id_fk" FOREIGN KEY ("hobby_id") REFERENCES "public"."hobby"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hobby_user" ON "hobby" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "hobby_user_name" ON "hobby" USING btree ("user_id","name");--> statement-breakpoint
CREATE INDEX "hobby_session_user_day" ON "hobby_session" USING btree ("user_id","day");