import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseFrontmatter } from './frontmatter.mjs'

const groups = [
  ['articles', 'src/data/articles'],
  ['publications', 'src/data/publications'],
  ['podcasts', 'src/data/podcasts'],
  ['multimedia', 'src/data/multimedia'],
]

const inventory = {}

for (const [group, directory] of groups) {
  const files = await readdir(directory)
  inventory[group] = []

  for (const file of files.filter((name) => name.endsWith('.mdx')).sort()) {
    const source = await readFile(join(directory, file), 'utf8')
    const frontmatter = parseFrontmatter(source)
    inventory[group].push({
      file,
      id: frontmatter.id ?? '',
      slug: frontmatter.slug ?? '',
      title: frontmatter.title ?? '',
      date: frontmatter.date ?? '',
      category: frontmatter.category ?? frontmatter.cat ?? '',
    })
  }
}

await mkdir('docs/wordpress', { recursive: true })
await writeFile('docs/wordpress/content-inventory.json', `${JSON.stringify(inventory, null, 2)}\n`)

console.log('Wrote docs/wordpress/content-inventory.json')
