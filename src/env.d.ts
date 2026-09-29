/// <reference types="astro/client" />
/// <reference path="../worker-configuration.d.ts" />

// Definido en astro.config.mjs (vite.define); ver src/middleware.ts.
declare const __BUILD_ID__: string

// `worker-configuration.d.ts` (generado por `wrangler types` a partir de
// wrangler.jsonc) declara `namespace Cloudflare { interface Env { ... } }`
// con los bindings/vars públicos — es el tipo de
// `import { env } from 'cloudflare:workers'` (Astro v6 quitó
// `Astro.locals.runtime.env`; ahora se importa el binding directo, ver
// src/pages/api/contact.ts).
//
// Los *secretos* (TURNSTILE_SECRET, CONTACT_RELAY_SECRET) no viven en
// wrangler.jsonc, así que no aparecen ahí: se añaden aquí a mano vía merge
// de namespace. Definidos con `wrangler secret put` en producción y en
// `.dev.vars` en local (ver DEPLOY_CLOUDFLARE.md §8).
declare namespace Cloudflare {
  interface Env {
    TURNSTILE_SECRET: string
    CONTACT_RELAY_SECRET: string
  }
}
