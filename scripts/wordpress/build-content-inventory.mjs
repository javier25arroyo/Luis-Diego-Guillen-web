import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const groups = [
  ['articles', 'src/data/articles'],
  ['publications', 'src/data/publications'],
  ['podcasts', 'src/data/podcasts'],
  ['multimedia', 'src/data/multimedia'],
]

function parseFrontmatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---/)
  if (!match) return {}

  const data = {}
  for (const line of match[1].split('\n')) {
    const separator = line.indexOf(':')
    if (separator === -1) continue

    const key = line.slice(0, separator).trim()
    const raw = line.slice(separator + 1).trim()
    data[key] = parseValue(raw)
  }
  return data
}

function parseValue(raw) {
  if (raw.startsWith('[') && raw.endsWith(']')) {
    return raw
      .slice(1, -1)
      .split(',')
      .map((item) => item.trim().replace(/^"|"$/g, ''))
      .filter(Boolean)
  }

  return raw.replace(/^"|"$/g, '')
}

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
