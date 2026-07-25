#!/usr/bin/env node
// Audita el contraste WCAG AA de cada combinación de tema que un visitante
// puede elegir en el panel de personalización (3 tonos de fondo x 4 acentos,
// en claro y oscuro). Lee los valores directamente de Layout.astro y
// main.css para no duplicar la paleta y quedar desactualizado.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const layoutSrc = readFileSync(path.join(root, 'src/layouts/Layout.astro'), 'utf-8')
const cssSrc = readFileSync(path.join(root, 'src/styles/main.css'), 'utf-8')

function extractObjectLiteral(src, varName) {
  const start = src.indexOf(`var ${varName} = {`)
  if (start === -1) throw new Error(`No se encontró "var ${varName}" en Layout.astro`)
  const braceStart = src.indexOf('{', start)
  let depth = 0
  for (let i = braceStart; i < src.length; i++) {
    if (src[i] === '{') depth++
    if (src[i] === '}') {
      depth--
      if (depth === 0) return new Function(`return ${src.slice(braceStart, i + 1)}`)()
    }
  }
  throw new Error(`Objeto "${varName}" sin cerrar en Layout.astro`)
}

const BG = extractObjectLiteral(layoutSrc, 'BG')
const AC = extractObjectLiteral(layoutSrc, 'AC')

function cssVar(name, block) {
  const re = new RegExp(`--${name}:\\s*([^;]+);`)
  const m = block.match(re)
  if (!m) throw new Error(`No se encontró --${name} en el bloque de CSS`)
  return m[1].trim()
}

const rootBlockMatch = cssSrc.match(/:root\s*{([^}]+)}/)
const darkBlockMatch = cssSrc.match(/\[data-theme="dark"\]\s*{([^}]+)}/)
if (!rootBlockMatch || !darkBlockMatch) throw new Error('No se encontraron los bloques :root / [data-theme="dark"] en main.css')

const lightBase = {
  page: cssVar('page', rootBlockMatch[1]),
  surface: cssVar('surface', rootBlockMatch[1]),
  surface2: cssVar('surface-2', rootBlockMatch[1]),
  ink: cssVar('ink', rootBlockMatch[1]),
  ink2: cssVar('ink-2', rootBlockMatch[1]),
  muted: cssVar('muted', rootBlockMatch[1]),
}

const darkBase = {
  page: cssVar('page', darkBlockMatch[1]),
  surface: cssVar('surface', darkBlockMatch[1]),
  surface2: cssVar('surface-2', darkBlockMatch[1]),
  ink: cssVar('ink', darkBlockMatch[1]),
  ink2: cssVar('ink-2', darkBlockMatch[1]),
  muted: cssVar('muted', darkBlockMatch[1]),
}

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const int = parseInt(n, 16)
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 }
}

function relativeLuminance({ r, g, b }) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}

function contrastRatio(hexA, hexB) {
  const lA = relativeLuminance(hexToRgb(hexA))
  const lB = relativeLuminance(hexToRgb(hexB))
  const [lighter, darker] = lA > lB ? [lA, lB] : [lB, lA]
  return (lighter + 0.05) / (darker + 0.05)
}

const AA_NORMAL = 4.5
const AA_LARGE = 3.0

const results = []
let failures = 0

function check(schemeLabel, tone, accentLabel, label, fg, bg, threshold) {
  const ratio = contrastRatio(fg, bg)
  const pass = ratio >= threshold
  if (!pass) failures++
  results.push({ scheme: schemeLabel, tone, accent: accentLabel, label, fg, bg, ratio, threshold, pass })
}

// --- Claro: 3 tonos de fondo x 4 acentos ---
for (const [toneName, tone] of Object.entries(BG)) {
  for (const [accentHex, ac] of Object.entries(AC)) {
    const accentLabel = accentHex
    check('claro', toneName, accentLabel, 'texto (ink) / fondo página', lightBase.ink, tone.page, AA_NORMAL)
    check('claro', toneName, accentLabel, 'texto (ink) / superficie', lightBase.ink, tone.surface, AA_NORMAL)
    check('claro', toneName, accentLabel, 'texto (ink) / superficie-2', lightBase.ink, tone.surface2, AA_NORMAL)
    check('claro', toneName, accentLabel, 'texto secundario (ink-2) / fondo página', lightBase.ink2, tone.page, AA_NORMAL)
    check('claro', toneName, accentLabel, 'texto muted / fondo página', lightBase.muted, tone.page, AA_NORMAL)
    check('claro', toneName, accentLabel, 'enlace (accent) / fondo página', accentHex, tone.page, AA_NORMAL)
    check('claro', toneName, accentLabel, 'enlace (accent) / superficie', accentHex, tone.surface, AA_NORMAL)
    check('claro', toneName, accentLabel, 'botón: texto (page) / fondo (accent)', tone.page, accentHex, AA_NORMAL)
    check('claro', toneName, accentLabel, 'énfasis (accent-deep) / fondo página [texto grande]', ac.deep, tone.page, AA_LARGE)
  }
}

// --- Oscuro: fondo fijo x 4 acentos (usa ac.soft como --accent) ---
for (const [accentHex, ac] of Object.entries(AC)) {
  const accentLabel = accentHex
  check('oscuro', '(fijo)', accentLabel, 'texto (ink) / fondo página', darkBase.ink, darkBase.page, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'texto (ink) / superficie', darkBase.ink, darkBase.surface, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'texto (ink) / superficie-2', darkBase.ink, darkBase.surface2, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'texto secundario (ink-2) / fondo página', darkBase.ink2, darkBase.page, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'texto muted / fondo página', darkBase.muted, darkBase.page, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'enlace (accent=soft) / fondo página', ac.soft, darkBase.page, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'enlace (accent=soft) / superficie', ac.soft, darkBase.surface, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'botón: texto (page) / fondo (accent=soft)', darkBase.page, ac.soft, AA_NORMAL)
  check('oscuro', '(fijo)', accentLabel, 'énfasis (accent-deep=original) / fondo página [texto grande]', accentHex, darkBase.page, AA_LARGE)
}

const failing = results.filter((r) => !r.pass)

console.log(`Auditoría de contraste — ${results.length} combinaciones revisadas\n`)

if (failing.length === 0) {
  console.log('✔ Todas las combinaciones cumplen WCAG AA.')
} else {
  console.log(`✘ ${failing.length} combinación(es) por debajo del umbral AA:\n`)
  for (const r of failing) {
    console.log(
      `  [${r.scheme}${r.tone !== '(fijo)' ? ` · ${r.tone}` : ''} · acento ${r.accent}] ${r.label}\n` +
        `    ${r.fg} sobre ${r.bg} → ${r.ratio.toFixed(2)}:1 (mínimo ${r.threshold}:1)`,
    )
  }
}

console.log(`\nResumen: ${results.length - failures}/${results.length} pasan.`)
process.exit(failures > 0 ? 1 : 0)
