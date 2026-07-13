CREATE TABLE "homepage_top_news" (
	"id" serial PRIMARY KEY NOT NULL,
	"article_id" integer NOT NULL,
	"order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "articles_to_authors" DROP CONSTRAINT "articles_to_authors_article_id_articles_id_fk";
--> statement-breakpoint
ALTER TABLE "articles_to_categories" DROP CONSTRAINT "articles_to_categories_article_id_articles_id_fk";
--> statement-breakpoint
ALTER TABLE "articles_to_tags" DROP CONSTRAINT "articles_to_tags_article_id_articles_id_fk";
--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "legacy_id" integer;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "subtitle" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "byline" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "header_image_caption" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "feature_content" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
ALTER TABLE "authors" ADD COLUMN "twitter_profile" text;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "is_archived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "homepage_top_news" ADD CONSTRAINT "homepage_top_news_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "homepage_top_news_article_id_unique" ON "homepage_top_news" USING btree ("article_id");--> statement-breakpoint
CREATE UNIQUE INDEX "homepage_top_news_order_unique" ON "homepage_top_news" USING btree ("order");--> statement-breakpoint
ALTER TABLE "articles_to_authors" ADD CONSTRAINT "articles_to_authors_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "articles_to_categories" ADD CONSTRAINT "articles_to_categories_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "articles_to_tags" ADD CONSTRAINT "articles_to_tags_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "articles_to_tags_tag_id_idx" ON "articles_to_tags" USING btree ("tag_id");