import type { Review } from '../cms/types'

export const SITE = {
  name: 'Luis Diego Guillén',
  // Nombre legal completo (titular responsable, ver docs/concepto-sitio-web-mandamientos.md
  // seccion 0 y el texto de /politica). No sustituye la marca publica "Luis Diego
  // Guillén" (no negociable) en ningun lugar visible: solo se usa en metadata
  // estructurada (Person.alternateName), para que buscadores asocien el nombre
  // legal completo con este sitio sin cambiar lo que ve el visitante.
  legalName: 'Luis Diego Guillén Martínez',
  roles: 'Psicólogo · Científico cognitivo · Escritor',
  tagline: 'Pensar la ciencia para comprender el mundo',
  email: 'info@luisdiegoguillen.com',
  license: 'Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International',
  // Perfiles externos que hablan de ESTA persona, para que Google corrobore la
  // entidad y la separe de sus homónimos (hay un Luis Diego Guillén Jiménez,
  // académico del mismo TEC, con ORCID, Google Scholar y Wikidata propios).
  //
  // Cada URL de aquí se verificó a mano el 2026-09-05: debe resolver 200 y ser
  // sobre él. Una URL rota o de otra persona es peor que no poner ninguna,
  // porque ata la entidad a algo equivocado. Se retiraron dos que fallaban:
  // un perfil de LinkedIn que devuelve 404 y la portada https://www.tec.ac.cr,
  // que no es un perfil suyo sino la institución (ahora va en `worksFor`).
  // Goodreads se añadió el 2026-09-24: su página de autor lista «La alquimia
  // de la Bestia». X, Instagram y LinkedIn (los mismos de `SOCIAL`) los
  // confirmó el cliente ese mismo día.
  sameAs: [
    'https://www.facebook.com/LDiegoGuillen',
    'https://x.com/LuisDGuillen',
    'https://www.instagram.com/luisdiegoguillen/',
    'https://www.linkedin.com/in/luis-diego-guill%C3%A9n-b17086188/',
    'https://urukeditores.com/autores/luis-diego-guillen/',
    'https://www.tec.ac.cr/luis-diego-guillen-martinez',
    'https://www.goodreads.com/author/show/17162501.Luis_Diego_Guillen',
  ],
  // Empleador declarado por su perfil institucional del TEC (Departamento de
  // Orientación y Psicología, Centro Académico de Alajuela).
  worksFor: {
    name: 'Instituto Tecnológico de Costa Rica',
    url: 'https://www.tec.ac.cr',
  },
  // De la biografía que escribió el cliente (concepto del 30-05-2026, «El autor»);
  // coincide con su ficha en Uruk Editores. Es donde nació, no un consultorio.
  birthPlace: 'San José, Costa Rica',
  // Retrato del autor ya presente en el repo; da a la entidad una imagen propia.
  image: '/images/autor.webp',
  award: [
    'Premio Nacional de Literatura Aquileo J. Echeverría (2016)',
    'Premio Bienal de la Academia Costarricense de la Lengua (2017)'
  ],
  knowsAbout: ['Psicología', 'Ciencia cognitiva', 'Divulgación científica', 'Alfabetización crítica', 'Pensamiento crítico'],
}

// Obras reales del autor (p7/p8 en src/data/publications, con su `cover` en el
// frontmatter) y reseñas reales de `REVIEWS`. WordPress es la fuente: estas
// copias solo respaldan al sitio cuando la API de WordPress no responde (ver
// src/cms/index.ts). La portada en WordPress es la imagen destacada.
export const PERMANENT_PUBLICATION_SLUGS = ['el-nectar-de-las-tinieblas', 'la-alquimia-de-la-bestia']

// Redes del bloque "Síganos" del pie. Misma regla que `sameAs`: solo URLs
// verificadas a mano, y una red sin URL no se muestra (mejor ausente que un
// enlace roto o a un homónimo). Pendiente de confirmar con el cliente el
// perfil de Spotify. Con WordPress, el cliente edita las URL en «Ajustes del
// sitio → Redes sociales» (campos `social_<id>`); estas son las de origen.
// `id` es también el nombre del ícono en Icon.astro.
export const SOCIAL: { id: string; label: string; url: string }[] = [
  // Cambiado a /LDiegoGuillen el 2026-09-29 a pedido del cliente (el
  // 2026-09-24 había confirmado /luisdiego.guillen). Es el mismo de
  // `SITE.sameAs`.
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/LDiegoGuillen' },
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/luisdiegoguillen/' },
  { id: 'spotify', label: 'Spotify', url: '' },
  { id: 'youtube', label: 'YouTube', url: '' },
  { id: 'x', label: 'X', url: 'https://x.com/LuisDGuillen' },
  { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/luis-diego-guill%C3%A9n-b17086188/' },
]

export const NAV = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'autor', label: 'El autor' },
  { id: 'articulos', label: 'Artículos' },
  { id: 'publicaciones', label: 'Publicaciones' },
  { id: 'podcasts', label: 'Podcasts' },
  { id: 'multimedia', label: 'Multimedia' },
  { id: 'resenas', label: 'Reseñas' },
  { id: 'summa', label: 'Summa Scientiae' },
  { id: 'contacto', label: 'Contáctenos' },
] as const

// Vacios a proposito. Estos arrays contenian datos de muestra inventados que
// estaban publicados en produccion a nombre del autor: 4 novedades ficticias
// (un ensayo, un episodio de podcast y una resena externa que no existen) y 4
// cifras de trayectoria fabricadas ("120+ articulos", "40+ episodios") que el
// propio sitio desmentia, porque no hay ningun articulo ni podcast cargado.
// El ticker y el bloque de cifras se ocultan solos cuando estan vacios.
// Para reponerlos hace falta que el cliente aporte datos reales verificados.
export const NEWS: { id: string; date: string; text: string }[] = []

export const STATS: { value: string; label: string }[] = []

// Las 4 "entradas" que vivían aquí (kind: 'entrada') se movieron al CPT
// `summa` — ver docs/superpowers/specs/2026-09-13-summa-scientiae-cpt-design.md.
// Este repetidor configura las tarjetas; las publicaciones viven en `recurso`.
// Frases verbatim del concepto del cliente (PDF 30-05, p. 22-23; ver
// docs/concepto-sitio-web-mandamientos.md §7).
export const SUMMA_AREAS = [
  { id: 's5', slug: 'biblioteca-de-la-ciencia', title: 'Biblioteca de la ciencia', desc: 'Libros fundamentales para descubrir, comprender y disfrutar la ciencia', image: '/images/Biblioteca-de-la-ciencia.webp' },
  { id: 's6', slug: 'para-comprender-mejor-la-ciencia', title: 'Para comprender mejor la ciencia', desc: 'Herramientas para desarrollar la curiosidad y el espíritu crítico', image: '/images/Para-comprender-mejor-la-ciencia.webp' },
  { id: 's7', slug: 'acceso-abierto-al-conocimiento', title: 'Acceso abierto al conocimiento', desc: 'Bibliotecas digitales y recursos abiertos para aprender e investigar', image: '/images/Acceso-abierto-al-conocimiento.webp' },
  { id: 's8', slug: 'la-ciencia-en-imagenes-y-relatos', title: 'La ciencia en imágenes y relatos', desc: 'Documentales, películas y series para explorar la ciencia', image: '/images/La-ciencia-en-imágenes-y-relatos.webp' },
]

// Identificadores permanentes: editar el título de una tarjeta no cambia su URL.
export const RESOURCE_CATEGORIES = SUMMA_AREAS

// Las 4 categorías editoriales de Summa (fijas, mismo documento §7). Cada una
// tiene su página de listado en /summa/<slug>; una entrada del CPT `summa`
// pertenece a la categoría cuyo nombre coincide con su campo `category` (ver
// src/lib/summa.ts). La imagen ilustra la categoría y sirve de respaldo a las
// entradas que no traen imagen propia.
export const SUMMA_CATEGORIES = [
  {
    slug: 'el-espiritu-de-la-ciencia',
    name: 'El espíritu de la ciencia',
    desc: 'Principios, ideas y valores que hacen posible el conocimiento científico',
    image: '/images/El-espiritu-de-la-ciencia.webp',
  },
  {
    slug: 'comprendiendo-la-gran-familia-humana',
    name: 'Comprendiendo la gran familia humana',
    desc: 'Nuestra historia evolutiva y el lugar que ocupamos en el universo',
    image: '/images/Comprendiendo-la-gran-familia-humana.webp',
  },
  {
    slug: 'ciencia-cultura-y-sociedad',
    name: 'Ciencia, cultura y sociedad',
    desc: 'Un diálogo permanente entre la ciencia y las sociedades humanas',
    image: '/images/Ciencia-cultura-sociedad.webp',
  },
  {
    slug: 'psicologia-y-cognicion',
    name: 'Psicología y cognición',
    desc: 'Cómo construimos nuestra vivencia del mundo',
    image: '/images/Psicologia-cognicion.webp',
  },
] as const

export const PUB_CATEGORIES = [
  { id: 'novelas', label: 'Novelas' },
  { id: 'divulgacion', label: 'Divulgación científica' },
  { id: 'relatos', label: 'Relatos breves de ficción' },
  { id: 'ensayos', label: 'Ensayos y artículos académicos' },
  { id: 'colaboraciones', label: 'Colaboraciones' },
]

export const REVIEWS: Review[] = [
  // Reseñas reales aportadas por el cliente (PDF "Texto y enlaces para incorporar
  // en sección publicaciones", 16 sep 2026) — verificadas: la URL de Ístmica
  // resuelve a la reseña real (que confirma edición Uruk 2016, 512 páginas).
  // Orden pedido por el cliente (rev. 19 sep 2026): libro más reciente primero
  // (El néctar…, luego La alquimia…) y, dentro de cada libro, la reseña más reciente.
  // Van primero para que no queden en la página 2 del listado (paginado de a 6,
  // ver list-controls.ts) detrás de las 4 muestras de r1-r4 (esas sí son
  // ficticias, con url:"#", por eso no llevan a ningún lado — ver
  // project-content-delivery-scope en memoria: fuera de alcance completarlas).
  {
    id: 'r7',
    title: 'El néctar de las tinieblas: política gore',
    source: 'Semanario Universidad, Costa Rica',
    date: '08 de octubre de 2025',
    about: 'El néctar de las tinieblas',
    url: 'https://semanariouniversidad.com/suplementos/el-nectar-de-las-tinieblas-politica-gore/',
    by: 'Bernabé Berrocal',
    pubSlug: 'el-nectar-de-las-tinieblas',
    excerpt: '¿Es la violencia fracaso del pensamiento, consecuencia de un salvajismo inherente? El néctar de las tinieblas hurga en lo inhumano (mediante la vejación de la corporeidad de sus personajes, precio por ser o pensar diferente) y reflexiona sobre el asidero metafísico que sustenta los genocidios de nuestros tiempos, confluencia entre fantasía y política o artilugio para la manipulación y desdeñar la existencia del otro, recordatorio de lo que el historiador camerunés Achille Mbembe denominó necropolítica: la marginación étnica y cultural para decidir quiénes deben morir.',
  },
  {
    id: 'r5',
    title: 'Reseña de La alquimia de la Bestia',
    source: 'Revista Ístmica, Universidad Nacional de Costa Rica, número 34',
    date: '31 de julio de 2024',
    about: 'La alquimia de la Bestia',
    url: 'https://www.revistas.una.ac.cr/index.php/istmica/article/view/20077/30902',
    by: 'Emilio Vargas Mena',
    pubSlug: 'la-alquimia-de-la-bestia',
    excerpt: 'La alquimia de la Bestia, desde la actual perspectiva del contrapoder indígena y su saber insurrecto, puede leerse como una crítica al poder disciplinario y su saber dominante, no solo de gran valor literario, sino también histórico, pues pone en evidencia, con profundidad y dramatismo, la violencia y discriminación tanto patriarcal como racista contra los pueblos indígenas en Costa Rica, en un período álgido de su complicada historia política; violencia y discriminación que se siguen proyectando hasta hoy, incluso con asesinatos impunes de líderes indígenas en el estado republicano del siglo XXI.',
  },
  {
    id: 'r6',
    title: 'La alquimia de la Bestia: un relato insólito',
    source: 'Periódico La Nación, Costa Rica',
    date: '09 de abril de 2017',
    about: 'La alquimia de la Bestia',
    url: 'https://www.nacion.com/viva/cultura/resena-de-la-alquimia-de-la-bestia-un-relato-insolito/ND357BRRKBEXPN7WPO6Q5YHXHY/story/',
    by: 'Rafael Ángel Herra',
    pubSlug: 'la-alquimia-de-la-bestia',
    excerpt: 'Llegados a este punto podemos inventar una clave: La alquimia de la Bestia es un relato insólito, minuciosamente desarrollado, en el cual convergen recursos de órdenes muy diferentes, desde la novela histórica hasta el realismo, que subvierte la normalidad del comportamiento humano en la figura del protagonista, pasando por esbozos psicológicos y mágicos.',
  },
  // Muestras ficticias (sin reseña real detrás, url:"#" a propósito — no
  // clicables, ver resenas.astro `hasLink`). Van al final para no tapar las
  // reseñas reales de arriba en la página 1 del listado.
  { id: 'r1', title: 'Una defensa lúcida de la razón', source: 'Revista de Cultura Científica', date: 'mayo 2026', about: 'El espíritu de la ciencia', url: '#' },
  { id: 'r2', title: 'Prosa de hondura serena', source: 'Suplemento Literario Nacional', date: 'marzo 2023', about: 'La memoria del agua dulce', url: '#' },
  { id: 'r3', title: 'El mejor punto de entrada a la mente', source: 'Ciencia Hoy', date: 'febrero 2020', about: 'Comprender la mente', url: '#' },
  { id: 'r4', title: 'Riguroso y accesible a la vez', source: 'Cuadernos de Psicología', date: 'noviembre 2021', about: 'Cognición y conocimiento', url: '#' },
]

