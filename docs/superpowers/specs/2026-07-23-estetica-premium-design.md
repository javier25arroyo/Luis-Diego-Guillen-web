# Diseño: revisión estética premium del sitio

## Contexto

Sitio "Luis Diego Guillén" (Astro + WordPress headless). Sistema de diseño ya existe y es maduro: paleta editorial cálida (`src/styles/main.css`), tipografía display serif (Newsreader) + body sans (Instrument Sans) + mono (JetBrains Mono para eyebrows), soporte dark mode vía tokens CSS (`--page`, `--ink`, `--accent`, etc.), tokens de spacing/transición (`--dur`, `--ease`, `--radius`).

Objetivo: pulir ese sistema y las 15 páginas existentes hasta una terminación "premium editorial" (referencia: revistas digitales tipo Aeon/The Atlantic — tipografía grande, mucho whitespace, ritmo lento), sin romper la arquitectura actual (Astro SSR, adaptador WordPress/MDX, dark mode).

No es un rediseño desde cero. Es refinamiento: consistencia, jerarquía, spacing, contraste, detalle.

## Alcance

- Las 15 páginas del sitio: `index`, `autor`, `articulos` (listado + detalle), `publicaciones` (listado + detalle), `podcasts` (listado + detalle), `multimedia` (listado + detalle), `resenas`, `summa`, `contacto`, `suscribase`, `mapa`, `politica`, `404`.
- Los 21 componentes compartidos en `src/components/`.
- Ambos temas (claro y oscuro).
- Fuera de alcance: contenido editorial nuevo, cambios de arquitectura (Astro/WordPress), nuevas páginas o secciones, features nuevas.

## Fases

### Fase 1 — Componentes base (cascada)

Pulir en orden de impacto (más reusados primero): `Nav`, `Footer`, `Button`, `ContentCard`, `BookCard`, `MediaListing`, `AuthorBox`, `Section`/`SectionHead`, `Eyebrow`, `Tag`, `Breadcrumb`, `Signature`, `NewsCarousel`, `Reveal`, `PrevNext`, `Related`, `ConversationForm`, `TopBar`, `Icon`, `PH`.

Para cada uno:
- Jerarquía tipográfica consistente con la escala existente (`display-xl/l/m/s`, `eyebrow`, `lede`).
- Ritmo vertical (spacing consistente entre bloques, usando la escala de Tailwind ya en uso).
- Estados hover/focus visibles y consistentes (reusar `--dur`/`--ease`).
- Contraste AA en ambos temas.
- Micro-interacciones sutiles donde sume (no decorativas porque sí).

Cambios se hacen en el componente una sola vez; se propagan automático a las páginas que lo usan.

### Fase 2 — Páginas individuales

Pase página por página con los componentes de Fase 1 ya pulidos debajo. Foco en lo que es específico de cada página y no vive en un componente compartido:
- Layout y composición above-the-fold.
- Longitud de línea / `measure` en bloques de texto largo.
- Casos de contenido vacío o placeholder (ej. sin imagen destacada).
- Consistencia de spacing entre secciones dentro de la página.

### Fase 3 — Accessibility audit (WCAG 2.1 AA)

Sobre el sitio ya pulido (Fases 1-2), auditoría formal:
- Contraste de color (texto/fondo, ambos temas).
- Foco visible y orden de tab lógico.
- Navegación completa por teclado (incluye `ConversationForm`, `NewsCarousel` si es interactivo).
- Landmarks y atributos ARIA donde corresponda.
- Touch targets ≥44px en elementos interactivos.
- Alt text en imágenes.

Hallazgos se corrigen inline, no se documentan aparte.

### Fase 4 — Verificación

- `pnpm build` y `pnpm test` (vitest) para confirmar que no hay regresión de compilación/tests.
- `pnpm dev` + capturas de pantalla (browser) antes/después de páginas clave.
- Usuario revisa capturas y aprueba.

## Testing

- `pnpm test` (vitest) debe seguir pasando — no se tocan mappers/lógica de contenido, solo capas visuales (`.astro`, `main.css`).
- `pnpm build` debe compilar sin errores (Astro type-check incluido vía `astro check` si aplica).
- Verificación visual manual vía browser en ambos temas.

## Riesgos / notas

- Cambios en `main.css` (tokens compartidos) afectan todo el sitio a la vez — verificar ambos temas después de cada cambio de token.
- WordPress como fuente de contenido (`VITE_CMS=wordpress`) no se toca en este trabajo — se usa `VITE_CMS=mdx` (contenido local) para iterar más rápido sin depender del stack Docker.
