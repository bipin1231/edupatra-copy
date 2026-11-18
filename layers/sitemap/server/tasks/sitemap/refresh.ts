export default defineTask({
  meta: {
    name: 'sitemap:refresh',
    description: 'Build sitemaps from the database and upload them to R2 (scheduled every 3 hours)',
  },
  async run() {
    const result = await publishSitemapsToR2()
    return { result: 'Success', ...result }
  },
})
