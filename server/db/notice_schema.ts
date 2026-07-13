import { relations } from 'drizzle-orm'
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'
import { categories, tags } from '../../layers/article/server/schema'

export const notices = pgTable('notices', {
  id: serial().primaryKey(),
  title: text().notNull(),
  slug: text().notNull().unique(),
  content: text().notNull(),
  organizationId: integer().references(() => categories.id),
  published: boolean().notNull().default(true),
  bsDate: text(),
  thumbnail: text(),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
})

export const noticesToTags = pgTable('notices_to_tags', {
  noticeId: integer().notNull().references(() => notices.id),
  tagId: integer().notNull().references(() => tags.id),
})

export const noticesRelations = relations(notices, ({ many, one }) => ({
  tags: many(noticesToTags),
  organization: one(categories, {
    fields: [notices.organizationId],
    references: [categories.id],
  }),
}))

export const noticesToTagsRelations = relations(noticesToTags, ({ one }) => ({
  notice: one(notices, {
    fields: [noticesToTags.noticeId],
    references: [notices.id],
  }),
  tag: one(tags, {
    fields: [noticesToTags.tagId],
    references: [tags.id],
  }),
}))
