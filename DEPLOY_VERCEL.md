# Despliegue del frontend en Vercel (BKL-06)

Guía de despliegue del sitio (Astro SSR) en Vercel, con proxy de WordPress y
comportamiento correcto en todas las rutas.

## 1. Proyecto en Vercel

Vercel detecta Astro automáticamente. Ajustes recomendados:

| Ajuste           | Valor                                            |
| ---------------- | ------------------------------------------------ |
| Framework Preset | Astro                                            |
| Build Command    | `pnpm build`                                     |
| Output           | Automático (adaptador `@astrojs/vercel`, Build Output API) |
| Install Command  | `pnpm install`                                   |
| Node.js          | 20.x o superior                                  |

No hace falta publicar `dist/` a mano: el adaptador genera `.vercel/output/`
(funciones serverless + estáticos) y Vercel lo sirve.

## 2. Variables de entorno (Production y Preview)

```bash
VITE_CMS=wordpress
# Opción recomendada (directo al CMS):
VITE_WORDPRESS_API_URL=https://cms.luisdiegoguillen.com/wp-json/wp/v2
# Opción por proxy de mismo origen (equivalente a la config original del backlog):
# VITE_WORDPRESS_API_URL=/wp-json/wp/v2
```

Para desarrollo con contenido local no se define nada: `VITE_CMS` cae a `mdx` y
usa `src/data/**/*.mdx`.

## 3. Proxy `/wp-json/*` sin CORS

`src/pages/wp-json/[...path].ts` es un endpoint de Astro que reenvía
`/<sitio>/wp-json/*` a `https://cms.luisdiegoguillen.com/wp-json/*` **en el
servidor**. Ventajas:

- El navegador (si alguna vez consulta la API) lo hace al **mismo origen** → sin CORS.
- En SSR, con `VITE_WORDPRESS_API_URL` absoluta, el servidor consulta el CMS
  directamente (sin salto extra). Con ruta relativa, se resuelve al origen del
  sitio y pasa por este proxy.

El origen del CMS se toma de `VITE_WORDPRESS_API_URL` (si es absoluta) o de
`WORDPRESS_CMS_ORIGIN`.

## 4. Rutas y recargas directas

Al ser **SSR**, cada ruta (incluidas `/autor`, `/articulos`, y los detalles por
slug como `/articulos/mi-articulo`) se renderiza en el servidor. Una recarga
directa o un enlace profundo responden con la aplicación, **nunca con 404**
del hosting. Los slugs inexistentes devuelven un **404 real** con página propia.

## 5. Caché y publicaciones nuevas

`src/middleware.ts` añade a las páginas HTML:

```
Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=600
```

El CDN de Vercel sirve la página desde el borde durante 60 s y la revalida en
segundo plano, así que **una publicación nueva en WordPress aparece en ~1 minuto**
sin quedar retenida indefinidamente. El proxy `/wp-json/*` usa `s-maxage=60` con
`stale-while-revalidate=300`.

## 6. Dominio (se coordina con BKL-01 / BKL-09)

- `www.luisdiegoguillen.com` → apuntar al proyecto de Vercel.
- Apex `luisdiegoguillen.com` → redirección permanente a `www`.
- HTTPS lo gestiona Vercel automáticamente.

> El cambio de DNS y el corte a producción se ejecutan en BKL-09; esta guía deja
> el frontend listo y verificable en un entorno de **preview** antes del corte.

## 7. Checklist de verificación (preview)

- [ ] `pnpm build` compila sin errores y el preview de Vercel carga la portada.
- [ ] `VITE_CMS=wordpress` con la API configurada muestra contenido del CMS.
- [ ] `/<preview>/wp-json/wp/v2/articulo` responde JSON del CMS (proxy).
- [ ] Recarga directa de `/autor` y de un detalle por slug responde 200 (sin 404).
- [ ] Una publicación nueva en WordPress aparece en el frontend en ~1 minuto.
