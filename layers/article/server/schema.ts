import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import { pgTable, text, integer, serial, boolean, timestamp, uniqueIndex, index, jsonb } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const tags = pgTable('tags', {
  id: serial().primaryKey(),
  name: text().notNull(),
  englishName: text(),
  slug: text().notNull().unique(),
  description: text(),
  image: text(),
  isOrganization: boolean().notNull().default(false),
  isNoticeType: boolean().notNull().default(false),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
})

export const categories = pgTable('categories', {
  id: serial().primaryKey(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  order: integer().notNull().default(0),
  description: text(),
  image: text(),
  parentId: integer().references((): AnyPgColumn => categories.id, { onDelete: 'set null' }),
  isArchived: boolean().notNull().default(false),
  isNewsCategory: boolean().notNull().default(false),
  isOrganization: boolean().notNull().default(false),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
})

export const authors = pgTable('authors', {
  id: serial().primaryKey(),
  name: text().notNull(),
  englishName: text(),
  slug: text().notNull().unique(),
  subtitle: text(),
  description: text(),
  image: text(),
  hideAuthorName: boolean().notNull().default(true),
  twitterProfile: text(),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
})

export const articles = pgTable('articles', {
  id: serial().primaryKey(),
  /** Id from previous CMS */
  legacyId: integer(),
  title: text().notNull(),
  subtitle: text(),
  byline: text(),
  slug: text().notNull().unique(),
  content: text().notNull(),
  published: boolean().notNull().default(true),
  pinned: boolean().notNull().default(false),
  hideAuthorName: boolean().notNull().default(false),
  authorId: integer().references(() => authors.id),

  generateExcerpt: boolean().notNull().default(true),
  manualExcerpt: text(),
  autoExcerpt: text(),
  excerpt: text(),
  bsDate: text(),

  headerImage: text(),
  headerImageCaption: text(),
  thumbnail: text(),
  /** Rich HTML shown instead of header image on article page when set */
  featureContent: text(),
  featureImageFromContent: text(),
  featureImageFromUpload: text(),
  featureImageSource: text().notNull().default('None'),
  featureImage: text(),

  publishedAt: timestamp({ withTimezone: true, mode: 'date' }),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),

  metadata: jsonb(),
})

export const homepageTopNews = pgTable('homepage_top_news', {
  id: serial().primaryKey(),
  articleId: integer().notNull().references(() => articles.id, { onDelete: 'cascade' }),
  order: integer().notNull(),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
}, table => [
  uniqueIndex('homepage_top_news_article_id_unique').on(table.articleId),
  uniqueIndex('homepage_top_news_order_unique').on(table.order),
])

export const articlesToTags = pgTable('articles_to_tags', {
  articleId: integer().notNull().references(() => articles.id, { onDelete: 'cascade' }),
  tagId: integer().notNull().references(() => tags.id),
}, table => [
  index('articles_to_tags_tag_id_idx').on(table.tagId),
])

export const articlesToCategories = pgTable('articles_to_categories', {
  articleId: integer().notNull().references(() => articles.id, { onDelete: 'cascade' }),
  categoryId: integer().notNull().references(() => categories.id),
})

export const articlesToAuthors = pgTable('articles_to_authors', {
  articleId: integer().notNull().references(() => articles.id, { onDelete: 'cascade' }),
  authorId: integer().notNull().references(() => authors.id),
})

export const tagsRelations = relations(tags, ({ many }) => ({
  articles: many(articlesToTags),
}))

export const categoriesRelations = relations(categories, ({ many, one }) => ({
  articles: many(articlesToCategories),
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: 'categoryTree',
  }),
  children: many(categories, { relationName: 'categoryTree' }),
}))

export const authorsRelations = relations(authors, ({ many }) => ({
  articles: many(articlesToAuthors),
}))

export const articlesRelations = relations(articles, ({ many, one }) => ({
  tags: many(articlesToTags),
  categories: many(articlesToCategories),
  authors: many(articlesToAuthors),
  author: one(authors, {
    fields: [articles.authorId],
    references: [authors.id],
  }),
  homepageTopNews: one(homepageTopNews),
}))

export const homepageTopNewsRelations = relations(homepageTopNews, ({ one }) => ({
  article: one(articles, {
    fields: [homepageTopNews.articleId],
    references: [articles.id],
  }),
}))

export const articlesToTagsRelations = relations(articlesToTags, ({ one }) => ({
  article: one(articles, {
    fields: [articlesToTags.articleId],
    references: [articles.id],
  }),
  tag: one(tags, {
    fields: [articlesToTags.tagId],
    references: [tags.id],
  }),
}))

export const articlesToCategoriesRelations = relations(articlesToCategories, ({ one }) => ({
  article: one(articles, {
    fields: [articlesToCategories.articleId],
    references: [articles.id],
  }),
  category: one(categories, {
    fields: [articlesToCategories.categoryId],
    references: [categories.id],
  }),
}))

export const articlesToAuthorsRelations = relations(articlesToAuthors, ({ one }) => ({
  article: one(articles, {
    fields: [articlesToAuthors.articleId],
    references: [articles.id],
  }),
  author: one(authors, {
    fields: [articlesToAuthors.authorId],
    references: [authors.id],
  }),
}))
