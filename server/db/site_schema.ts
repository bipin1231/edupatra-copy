import { relations } from 'drizzle-orm'
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'
import { tags } from '../../layers/article/server/schema'

export const ads = pgTable('ads', {
  id: serial().primaryKey(),
  start: timestamp({ withTimezone: true, mode: 'date' }).notNull(),
  end: timestamp({ withTimezone: true, mode: 'date' }).notNull(),
  file: text().notNull(),
  enabled: boolean().notNull().default(false),
  title: text(),
  url: text(),
  slot: text().notNull(),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
})

export const siteSettings = pgTable('site_settings', {
  id: serial().primaryKey(),
  currentColumnTagId: integer().references(() => tags.id),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
})

export const siteSettingsToTrendingTags = pgTable('site_settings_to_trending_tags', {
  siteSettingsId: integer().notNull().references(() => siteSettings.id),
  tagId: integer().notNull().references(() => tags.id),
})

export const siteSettingsRelations = relations(siteSettings, ({ many, one }) => ({
  trendingTags: many(siteSettingsToTrendingTags),
  currentColumnTag: one(tags, {
    fields: [siteSettings.currentColumnTagId],
    references: [tags.id],
  }),
}))

export const siteSettingsToTrendingTagsRelations = relations(siteSettingsToTrendingTags, ({ one }) => ({
  siteSettings: one(siteSettings, {
    fields: [siteSettingsToTrendingTags.siteSettingsId],
    references: [siteSettings.id],
  }),
  tag: one(tags, {
    fields: [siteSettingsToTrendingTags.tagId],
    references: [tags.id],
  }),
}))
