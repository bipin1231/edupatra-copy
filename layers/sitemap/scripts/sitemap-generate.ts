import 'dotenv/config'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { buildSitemapFiles } from '../server/utils/sitemapPublish'

const outDir = resolve(process.cwd(), '.sitemap-out')

async function writeFilesLocally(files: { key: string, xml: string }[]) {
  await mkdir(outDir, { recursive: true })
  for (const file of files) {
    const target = resolve(outDir, file.key)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, file.xml, 'utf8')
  }
}

async function main() {
  const result = await buildSitemapFiles()
  await writeFilesLocally(result.files)

  console.log('Sitemap generation OK')
  console.log(`  output: ${outDir}`)
  console.log(`  index (public): ${result.index}`)
  console.log(`  articles: ${result.articles}`)
  console.log(`  news: ${result.news}`)
  console.log(`  tags: ${result.tags}`)
  console.log(`  pages: ${result.pages}`)
  console.log(`  files: ${result.files.length}`)
  console.log('')
  console.log('Open locally:')
  console.log(`  file://${resolve(outDir, 'sitemap/sitemap_index.xml')}`)
  console.log(`  file://${resolve(outDir, 'sitemap/news.xml')}`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
