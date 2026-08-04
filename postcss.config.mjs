// Tailwind v4 vía PostCSS. Se usa en lugar de @tailwindcss/vite porque el
// plugin de Vite depende del binding nativo de rolldown (Astro 6 / Vite 8) que
// falla en build con "Missing field `tsconfigPaths`" (withastro/astro#16542).
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
