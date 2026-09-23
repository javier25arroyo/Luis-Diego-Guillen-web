// Lector mínimo del frontmatter de los .mdx de src/data (líneas `clave: valor`, valores
// entre comillas o listas `["a", "b"]`). Compartido por los scripts de scripts/wordpress.
export function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return {}

  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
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
