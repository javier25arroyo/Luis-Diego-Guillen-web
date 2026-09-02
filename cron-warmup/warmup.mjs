// Pre-calienta el caché de borde del sitio (ver src/middleware.ts) visitando
// las rutas de más tráfico cada 5 minutos, para que ningún visitante real
// encuentre el caché frío y pague la latencia de origen (WordPress).
const ROUTES = ['/', '/articulos', '/publicaciones', '/podcasts', '/multimedia', '/resenas', '/autor', '/summa']

export default {
  async scheduled(_event, env, ctx) {
    const base = env.WARMUP_BASE_URL.replace(/\/$/, '')
    ctx.waitUntil(
      Promise.all(
        ROUTES.map(async (path) => {
          try {
            const res = await fetch(base + path, { headers: { 'user-agent': 'ldg-cache-warmup/1' } })
            await res.arrayBuffer()
          } catch {
            // Un fallo puntual no debe tumbar el cron; la próxima corrida (5 min
            // después) lo vuelve a intentar. Un visitante real mientras tanto
            // solo paga la latencia de origen una vez, no un error.
          }
        }),
      ),
    )
  },
}
