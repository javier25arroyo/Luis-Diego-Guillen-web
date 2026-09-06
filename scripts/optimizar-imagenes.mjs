import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

// Uso: node scripts/optimizar-imagenes.mjs <directorioOrigen>
// Convierte los 3 activos permanentes del autor a WebP en public/images/.
const srcDir = process.argv[2]
if (!srcDir) {
  console.error('Falta el directorio de origen. Uso: node scripts/optimizar-imagenes.mjs <dir>')
  process.exit(1)
}

const outDir = join('public', 'images')
await mkdir(outDir, { recursive: true })

const jobs = [
  { in: 'autor.webp', out: 'autor.webp', width: 400, quality: 80 },
  { in: 'el-nectar-de-las-tinieblas.png', out: 'el-nectar-de-las-tinieblas.webp', width: 800, quality: 75 },
  { in: 'el-nectar-de-las-tinieblas.png', out: 'el-nectar-de-las-tinieblas-380.webp', width: 380, quality: 75 },
  { in: 'la-alquimia-de-la-Bestia.png', out: 'la-alquimia-de-la-bestia.webp', width: 800, quality: 78 },
  { in: 'la-alquimia-de-la-Bestia.png', out: 'la-alquimia-de-la-bestia-380.webp', width: 380, quality: 78 },
]

for (const job of jobs) {
  let pipeline = sharp(join(srcDir, job.in))
  if (job.width) pipeline = pipeline.resize({ width: job.width, withoutEnlargement: true })
  const info = await pipeline.webp({ quality: job.quality }).toFile(join(outDir, job.out))
  console.log(`${job.out}: ${info.width}x${info.height}, ${(info.size / 1024).toFixed(1)} KB`)
}
