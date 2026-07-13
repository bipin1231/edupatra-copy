import { listTopNews, searchPublishedArticles } from '../../../utils/topNewsAdmin'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const searchTerm = typeof query.q === 'string' ? query.q : ''
  const db = useDb()

  const [articles, selected] = await Promise.all([
    searchPublishedArticles(db, searchTerm),
    listTopNews(db),
  ])

  return {
    articles,
    selectedArticleIds: selected.map(item => item.articleId),
  }
})
