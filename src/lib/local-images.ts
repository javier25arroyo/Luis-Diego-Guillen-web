// Mapea rutas públicas ("/images/foo.webp", como las guarda el CMS/los datos
// locales) a su copia optimizable en src/assets/images/, para poder usar
// astro:assets <Image> sin cambiar el contrato de datos existente (los
// campos siguen siendo strings tipo "/images/foo.webp"). Solo cubre las
// imágenes locales duplicadas ahí (portadas p7/p8, autor, Summa); cualquier otra
// ruta devuelve undefined y el caller cae de vuelta a <img> normal.
const localAssets = import.meta.glob<{ default: ImageMetadata }>('/src/assets/images/*.webp', {
  eager: true,
})

export function localImage(publicPath: string | undefined): ImageMetadata | undefined {
  // Una URL absoluta (imagen subida a WordPress) nunca es una copia local,
  // aunque su nombre de archivo coincida con uno de src/assets/images.
  if (!publicPath || /^https?:\/\//i.test(publicPath)) return undefined
  const filename = publicPath.split('/').pop()
  return filename ? localAssets[`/src/assets/images/${filename}`]?.default : undefined
}
