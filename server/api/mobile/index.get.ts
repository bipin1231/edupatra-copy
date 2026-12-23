import { fetchHomepageArticles } from '#layers/article/server/utils/homepageArticlesData'
import type { HomeArticle } from '#layers/article/server/utils/homepageArticlesData'
import { mobileArticleImageUrl } from '#layers/article/server/utils/articleGeneratedImage'

function withCdnThumbnail(article: HomeArticle): HomeArticle {
  return { ...article, featureImage: mobileArticleImageUrl(article, article.featureImage, 'snippet') }
}

export default defineEventHandler(async () => {
  const homepage = await fetchHomepageArticles()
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
