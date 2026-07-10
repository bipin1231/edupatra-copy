import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const cartoons = pgTable('cartoons', {
  id: serial().primaryKey(),
  title: text().notNull(),
  slug: text().notNull().unique(),
  image: text(),
  date: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  createdAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true, mode: 'date' }).notNull().defaultNow().$onUpdate(() => new Date()),
})
