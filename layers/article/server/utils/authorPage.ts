import type { H3Event } from 'h3'
import { articles, articlesToAuthors, authors } from '~~/server/db/schema'
import { and, desc, eq, sql } from 'drizzle-orm'
import { articleCardImageSql } from '#layers/article/server/utils/articleCardImage'

export async function fetchAuthorPage(event: H3Event, slug: string) {
  const db = useDb()

  const authorResult = await db.select({
    id: authors.id,
    name: authors.name,
    slug: authors.slug,
    description: authors.description,
    image: authors.image,
    twitterProfile: authors.twitterProfile,
  }).from(authors).where(eq(authors.slug, slug)).limit(1)

  const author = authorResult[0]
  if (!author) {
    return null
  }

  const query = db.select({
    title: articles.title,
    slug: articles.slug,
    excerpt: articles.excerpt,
    featureImage: articleCardImageSql(),
    publishedAt: articles.publishedAt,
    byline: articles.byline,
    hasFeaturedContent: sql<boolean>`nullif(btrim(${articles.featureContent}), '') is not null`.as('hasFeaturedContent'),
  }).from(articles).innerJoin(articlesToAuthors, eq(articles.id, articlesToAuthors.articleId)).where(and(eq(articlesToAuthors.authorId, author.id), eq(articles.published, true))).orderBy(desc(articles.publishedAt))

  return {
    ...author,
    articles: await paginateResults(query, event),
  }
}
