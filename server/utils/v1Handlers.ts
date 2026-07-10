import type { H3Event } from 'h3'
import { articlesToCategories, authors, categories, tags } from '~~/server/db/schema'
import { eq } from 'drizzle-orm'
import { paginateResultsV1, V1_NESTED_PAGE_SIZE } from '#layers/base/server/utils/paginationV1'
import { getCategoryIdsBySlugWithDescendants } from '#layers/base/server/utils/categoryTree'
import {
  getArticleBySlug,
  getArticleRelations,
  getArticlesByAuthorSlugQuery,
  getArticlesByCategoryIdsQuery,
  getArticlesByTagSlugQuery,
  getPublishedArticlesQuery,
  getRecommendedArticles,
  searchArticlesQuery,
} from '#layers/article/server/services/articleQueries'
import {
  toArticleDetail,
  toArticleExcerpt,
  toAuthorV1,
  toCategoryV1,
  toTagV1,
} from '#layers/article/server/services/articleSerializers'
import {
  buildEdusanjalIndexData,
  buildMobileIndexData,
  buildWebIndexData,
  getTrendingTags,
} from '#layers/article/server/services/homepageIndex'
import {
  getNoticeBySlug,
  getNoticeRelations,
  getNoticeTagBySlug,
  getNoticesByOrganizationSlugQuery,
  getNoticesByTagSlugQuery,
  getPublishedNoticesQuery,
} from '#layers/notice/server/services/noticeQueries'
import { toNoticeDetail, toNoticeListItem } from '#layers/notice/server/services/noticeSerializers'
import {
  getCartoonBySlug,
  getCartoonsQuery,
  toCartoonDetail,
  toCartoonListItem,
} from '#layers/cartoon/server/services/cartoonQueries'
import { getActiveAdsBySlot } from '#layers/site/server/services/adQueries'

export async function handleV1Index() {
  return await buildWebIndexData(useDb())
}

export async function handleV1MobileIndex() {
  return await buildMobileIndexData(useDb())
}

export async function handleV1EdusanjalIndex() {
  return await buildEdusanjalIndexData(useDb())
}

export async function handleV1Trending() {
  return await getTrendingTags(useDb())
}

export async function handleV1Shell() {
  const db = useDb()
  const [trending, bfs] = await Promise.all([
    getTrendingTags(db),
    getActiveAdsBySlot(db),
  ])
  return { trending, bfs }
}

export async function handleV1Bfs() {
  return await getActiveAdsBySlot(useDb())
}

export async function handleV1NewsList(event: H3Event) {
  const db = useDb()
  const paginated = await paginateResultsV1(getPublishedArticlesQuery(db), event)
  return {
    ...paginated,
    results: paginated.results.map(toArticleExcerpt),
  }
}

export async function handleV1NewsDetail(slug: string) {
  const db = useDb()
  const article = await getArticleBySlug(db, slug)
  if (!article) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const related = await getArticleRelations(db, article.id)
  const categoryIds = await db.select({ categoryId: articlesToCategories.categoryId })
    .from(articlesToCategories)
    .where(eq(articlesToCategories.articleId, article.id))
  const recommended = await getRecommendedArticles(db, article.id, categoryIds.map(item => item.categoryId))
  return toArticleDetail(article, related, { related: recommended.related, fresh: recommended.fresh })
}

export async function handleV1NewsSearch(event: H3Event) {
  const queryParams = getQuery(event)
  const searchTerm = (queryParams.q as string) || ''
  const db = useDb()
  if (!searchTerm.trim()) {
    return { pagination: { count: 0, page: 1, pages: 1, previous: null, next: null, size: 20 }, results: [] }
  }
  const paginated = await paginateResultsV1(searchArticlesQuery(db, searchTerm), event)
  return { ...paginated, results: paginated.results.map(toArticleExcerpt) }
}

export async function handleV1CategoryDetail(event: H3Event, slug: string) {
  const db = useDb()
  const categoryData = await getCategoryIdsBySlugWithDescendants(db, slug)
  if (!categoryData) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const query = getArticlesByCategoryIdsQuery(db, categoryData.ids)
  const news = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return {
    ...toCategoryV1(categoryData.category),
    news: { ...news, results: news.results.map(toArticleExcerpt) },
  }
}

export async function handleV1CategoryNews(event: H3Event, slug: string) {
  const db = useDb()
  const categoryData = await getCategoryIdsBySlugWithDescendants(db, slug)
  if (!categoryData) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const query = getArticlesByCategoryIdsQuery(db, categoryData.ids)
  const paginated = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return { ...paginated, results: paginated.results.map(toArticleExcerpt) }
}

export async function handleV1AuthorList() {
  const db = useDb()
  return db.select().from(authors).where(eq(authors.hideAuthorName, false))
    .then(rows => rows.map(toAuthorV1))
}

export async function handleV1AuthorDetail(event: H3Event, slug: string) {
  const db = useDb()
  const [author] = await db.select().from(authors).where(eq(authors.slug, slug)).limit(1)
  if (!author || author.hideAuthorName) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const query = getArticlesByAuthorSlugQuery(db, slug)
  const news = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return {
    ...toAuthorV1(author),
    news: { ...news, results: news.results.map(toArticleExcerpt) },
  }
}

export async function handleV1AuthorNews(event: H3Event, slug: string) {
  const db = useDb()
  const query = getArticlesByAuthorSlugQuery(db, slug)
  const paginated = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return { ...paginated, results: paginated.results.map(toArticleExcerpt) }
}

export async function handleV1TagList() {
  const db = useDb()
  const rows = await db.select().from(tags)
  return rows.map(toTagV1)
}

export async function handleV1TagDetail(event: H3Event, slug: string) {
  const db = useDb()
  const [tag] = await db.select().from(tags).where(eq(tags.slug, slug)).limit(1)
  if (!tag) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const query = getArticlesByTagSlugQuery(db, slug)
  const news = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return {
    ...toTagV1(tag),
    news: { ...news, results: news.results.map(toArticleExcerpt) },
  }
}

export async function handleV1TagNews(event: H3Event, slug: string) {
  const db = useDb()
  const query = getArticlesByTagSlugQuery(db, slug)
  const paginated = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return { ...paginated, results: paginated.results.map(toArticleExcerpt) }
}

export async function handleV1NoticeList(event: H3Event) {
  const db = useDb()
  const paginated = await paginateResultsV1(getPublishedNoticesQuery(db), event)
  return { ...paginated, results: paginated.results.map(toNoticeListItem) }
}

export async function handleV1NoticeDetail(slug: string) {
  const db = useDb()
  const notice = await getNoticeBySlug(db, slug)
  if (!notice) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const related = await getNoticeRelations(db, notice.id)
  return toNoticeDetail(notice, related)
}

export async function handleV1NoticeOrganization(event: H3Event, slug: string) {
  const db = useDb()
  const [organization] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1)
  if (!organization) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const query = getNoticesByOrganizationSlugQuery(db, slug)
  const paginated = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return {
    ...paginated,
    organization: toCategoryV1(organization),
    results: paginated.results.map(toNoticeListItem),
  }
}

export async function handleV1NoticeTagList() {
  const db = useDb()
  const rows = await db.select().from(tags).where(eq(tags.isNoticeType, true))
  return rows.map(toTagV1)
}

export async function handleV1NoticeTagDetail(event: H3Event, slug: string) {
  const db = useDb()
  const tag = await getNoticeTagBySlug(db, slug)
  if (!tag) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const query = getNoticesByTagSlugQuery(db, slug)
  const notices = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return {
    ...toTagV1(tag),
    notices: { ...notices, results: notices.results.map(toNoticeListItem) },
  }
}

export async function handleV1NoticeTagNotices(event: H3Event, slug: string) {
  const db = useDb()
  const query = getNoticesByTagSlugQuery(db, slug)
  const paginated = await paginateResultsV1(query, event, { pageSize: V1_NESTED_PAGE_SIZE })
  return { ...paginated, results: paginated.results.map(toNoticeListItem) }
}

export async function handleV1CartoonList() {
  const db = useDb()
  const rows = await getCartoonsQuery(db)
  return rows.map(toCartoonListItem)
}

export async function handleV1CartoonMobileList() {
  const db = useDb()
  const rows = await getCartoonsQuery(db)
  return rows.map(toCartoonDetail)
}

export async function handleV1CartoonDetail(slug: string) {
  const db = useDb()
  const cartoon = await getCartoonBySlug(db, slug)
  if (!cartoon) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  return toCartoonDetail(cartoon)
}
