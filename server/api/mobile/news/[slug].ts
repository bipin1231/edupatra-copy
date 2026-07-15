import { articles, articlesToAuthors, articlesToCategories, articlesToTags, authors, categories, tags } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'
import { fetchRelatedArticlesByCategoryFromSlug } from '#layers/article/server/utils/related'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required',
    })
  }

  const db = useDb()

  const articleResult = await db.select({
    id: articles.id,
    title: articles.title,
    subtitle: articles.subtitle,
    byline: articles.byline,
    content: articles.content,
    excerpt: articles.excerpt,
    headerImage: articles.headerImage,
    headerImageCaption: articles.headerImageCaption,
    featureContent: articles.featureContent,
    featureImage: articles.featureImage,
    publishedAt: articles.publishedAt,
    updatedAt: articles.updatedAt,
    metadata: articles.metadata,
  }).from(articles).where(eq(articles.slug, slug)).limit(1)

  if (!articleResult[0]) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Page was not found',
    })
  }

  const article = articleResult[0]
  const articleId = article.id

  const [tagsResult, categoriesResult, authorsResult, related] = await Promise.all([
    db.select({
      name: tags.name,
      slug: tags.slug,
    })
      .from(tags)
      .innerJoin(articlesToTags, eq(tags.id, articlesToTags.tagId))
      .where(eq(articlesToTags.articleId, articleId)),
    db.select({
      name: categories.name,
      slug: categories.slug,
      parentId: categories.parentId,
    })
      .from(categories)
      .innerJoin(articlesToCategories, eq(categories.id, articlesToCategories.categoryId))
      .where(eq(articlesToCategories.articleId, articleId)),
    db.select({
      name: authors.name,
      slug: authors.slug,
      description: authors.description,
      image: authors.image,
    })
      .from(authors)
      .innerJoin(articlesToAuthors, eq(authors.id, articlesToAuthors.authorId))
      .where(eq(articlesToAuthors.articleId, articleId)),
    fetchRelatedArticlesByCategoryFromSlug(slug, 1, 10),
  ])

  return {
    ...article,
    headerImage: buildImageUrl(article.headerImage),
    featureImage: buildImageUrl(article.featureImage),
    tags: tagsResult,
    categories: categoriesResult,
    authors: authorsResult.map(author => ({
      ...author,
      image: buildImageUrl(author.image),
    })),
    related: related.results,
  }
})
