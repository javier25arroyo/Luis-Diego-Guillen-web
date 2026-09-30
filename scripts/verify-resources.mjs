// Prueba las rutas SSR contra un CMS de prueba en memoria, sin publicar datos.
// Ejecutar: node scripts/verify-resources.mjs
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const areas = [
  ['biblioteca-de-la-ciencia', 'Biblioteca de la ciencia'],
  ['para-comprender-mejor-la-ciencia', 'Para comprender mejor la ciencia'],
  ['acceso-abierto-al-conocimiento', 'Acceso abierto al conocimiento'],
  ['la-ciencia-en-imagenes-y-relatos', 'La ciencia en imágenes y relatos'],
]
const posts = [
  { id: 301, slug: 'libro-uno', date: '2026-09-29T12:00:00', title: { rendered: 'Libro uno' }, excerpt: { rendered: 'Resumen uno' }, content: { rendered: '<p>Contenido editable de prueba <a href="https://example.com/libro">Consultar libro</a></p>' }, acf: { category: areas[0][0] } },
  { id: 302, slug: 'libro-dos', date: '2026-09-29T11:00:00', title: { rendered: 'Libro dos' }, acf: { category: areas[0][0] } },
  { id: 303, slug: 'documental', date: '2026-09-29T10:00:00', title: { rendered: 'Documental' }, acf: { category: areas[3][0] } },
]
const cms = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  let result = []
  if (url.pathname.endsWith('/pages')) result = [{ id: 1, slug: 'ajustes-del-sitio', acf: {
    summa_areas: areas.map(([slug, title], index) => ({ slug, title: index === 0 ? 'Biblioteca editable' : title, desc: 'Descripción editable' })),
  } }]
  if (url.pathname.endsWith('/recurso')) result = url.searchParams.has('slug')
    ? posts.filter((post) => post.slug === url.searchParams.get('slug')) : posts
  res.writeHead(200, { 'content-type': 'application/json', 'X-WP-TotalPages': '1' })
  res.end(JSON.stringify(result))
})
await new Promise((resolve) => cms.listen(0, '127.0.0.1', resolve))
const portProbe = createServer()
await new Promise((resolve) => portProbe.listen(0, '127.0.0.1', resolve))
const port = portProbe.address().port
await new Promise((resolve) => portProbe.close(resolve))
let output = ''
const astro = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
  windowsHide: true,
  env: { ...process.env, VITE_CMS: 'wordpress', VITE_WORDPRESS_API_URL: `http://127.0.0.1:${cms.address().port}/wp-json/wp/v2`, WRANGLER_LOG_PATH: resolve('node_modules/.cache/resource-qa/wrangler.log') },
  stdio: ['ignore', 'pipe', 'pipe'],
})
astro.stdout.on('data', (data) => { output += data })
astro.stderr.on('data', (data) => { output += data })
const origin = `http://127.0.0.1:${port}`
async function page(path, status = 200) {
  const response = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
  assert.equal(response.status, status, path)
  return { response, html: await response.text() }
}
try {
  for (let attempt = 0; !output.includes('watching for file changes'); attempt++) {
    if (attempt > 120 || astro.exitCode !== null) throw new Error('Astro no inició: ' + output)
    await delay(500)
  }
  const portal = await page('/summa')
  for (const [slug] of areas) assert.ok(portal.html.includes(`href="/recursos/${slug}"`), slug)
  const listing = await page('/recursos/' + areas[0][0])
  assert.ok(listing.html.includes('Biblioteca editable'))
  assert.ok(listing.html.includes('/recursos/biblioteca-de-la-ciencia/libro-uno'))
  assert.ok(listing.html.includes('/recursos/biblioteca-de-la-ciencia/libro-dos'))
  assert.ok(!listing.html.includes('/documental'))
  const empty = await page('/recursos/' + areas[1][0])
  assert.ok(empty.html.includes('Aún no hay publicaciones'))
  const detail = await page('/recursos/biblioteca-de-la-ciencia/libro-uno')
  assert.ok(detail.html.includes('Contenido editable de prueba'))
  assert.ok(detail.html.includes('href="https://example.com/libro"'))
  const redirect = await page('/recursos/acceso-abierto-al-conocimiento/libro-uno', 301)
  assert.equal(redirect.response.headers.get('location'), '/recursos/biblioteca-de-la-ciencia/libro-uno')
  await page('/recursos/no-existe', 404)
  await page('/recursos/biblioteca-de-la-ciencia/borrador', 404)
  const sitemap = await page('/sitemap-content.xml')
  assert.ok(sitemap.html.includes('/recursos/biblioteca-de-la-ciencia/libro-uno'))
  console.log('OK: cuatro enlaces, títulos editables, listados por área, contenido, estado vacío, 301, 404 y sitemap.')
} finally {
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(astro.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
  else astro.kill('SIGTERM')
  cms.closeAllConnections()
  await new Promise((resolve) => cms.close(resolve))
}
