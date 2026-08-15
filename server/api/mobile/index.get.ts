import { fetchHomepageArticles } from '#layers/article/server/utils/homepageArticlesData'
import type { HomeArticle } from '#layers/article/server/utils/homepageArticlesData'
import { buildCdnImageUrl } from '#layers/base/server/utils/imageUrl'
import { buildHomepageCacheTags, setCachedResponseHeaders } from '#layers/article/server/utils/cacheTags'

function withCdnThumbnail(article: HomeArticle): HomeArticle {
  return { ...article, featureImage: buildCdnImageUrl(article.featureImage, 'snippet') }
}

export default defineEventHandler(async (event) => {
  const homepage = await fetchHomepageArticles()
  setCachedResponseHeaders(event, buildHomepageCacheTags())
  return {
    topNews: homepage.topNews.map(withCdnThumbnail),
    nextSix: homepage.nextSix.map(withCdnThumbnail),
    vichar: { ...homepage.vichar, articles: homepage.vichar.articles.map(withCdnThumbnail) },
    categories: homepage.categories.map(category => ({
      ...category,
      articles: category.articles.map(withCdnThumbnail),
    })),
  }
})
