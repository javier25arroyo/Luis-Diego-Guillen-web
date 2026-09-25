export interface FeedItem {
  title: string
  path: string
  date: string
  description: string
}

const escapeXml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!)

// RSS 2.0 con lo más reciente primero. Un ítem sin fecha válida va sin
// `pubDate` (y al final) en vez de declarar una inventada.
export function buildRss(channel: { origin: string; title: string; description: string }, items: FeedItem[]): string {
  const time = (date: string) => new Date(date).getTime() || 0
  const entries = [...items]
    .sort((a, b) => time(b.date) - time(a.date))
    .slice(0, 50)
    .map((item) => {
      const link = escapeXml(`${channel.origin}${item.path}`)
      const pubDate = time(item.date) ? `<pubDate>${new Date(item.date).toUTCString()}</pubDate>` : ''
      return `    <item><title>${escapeXml(item.title)}</title><link>${link}</link><guid>${link}</guid>${pubDate}<description>${escapeXml(item.description)}</description></item>`
    })

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(channel.title)}</title>
    <link>${channel.origin}</link>
    <description>${escapeXml(channel.description)}</description>
    <language>es</language>
    <atom:link href="${channel.origin}/rss.xml" rel="self" type="application/rss+xml" />
${entries.join('\n')}
  </channel>
</rss>
`
}
