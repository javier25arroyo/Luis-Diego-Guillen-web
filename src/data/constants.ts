import type { Review } from '../content/types'

export const SITE = {
  name: 'Luis Diego Guillén',
  roles: 'Psicólogo · Científico cognitivo · Escritor',
  tagline: 'Pensar la ciencia para comprender el mundo',
  email: 'info@luisdiegoguillen.com',
  license: 'Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International',
}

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

export const NEWS = [
  { id: 'n1', date: '10 jun 2026', text: 'Nueva entrega del proyecto Summa Scientiae: «El espíritu de la ciencia».' },
  { id: 'n2', date: '02 jun 2026', text: 'Publicado el ensayo sobre pensamiento crítico y desinformación.' },
  { id: 'n3', date: '24 may 2026', text: 'Episodio de podcast: cómo distinguir ciencia de pseudociencia.' },
  { id: 'n4', date: '15 may 2026', text: 'Reseña externa de «La gran familia humana» en revista cultural.' },
]

export const STATS = [
  { value: '120+', label: 'Artículos publicados' },
  { value: '6', label: 'Libros y ensayos' },
  { value: '40+', label: 'Episodios de podcast' },
  { value: '15', label: 'Años divulgando ciencia' },
]

export const SUMMA_AREAS = [
  { id: 's1', kind: 'entrada', title: 'El espíritu de la ciencia', desc: 'Qué es la ciencia como forma de conocimiento, su método y su actitud ante el mundo.' },
  { id: 's2', kind: 'entrada', title: 'Comprendiendo la gran familia humana', desc: 'Evolución, antropología y la unidad de nuestra especie en su diversidad.' },
  { id: 's3', kind: 'entrada', title: 'Ciencia, cultura y sociedad', desc: 'El papel de la ciencia en la vida pública, la democracia y la toma de decisiones.' },
  { id: 's4', kind: 'entrada', title: 'Psicología y cognición', desc: 'Cómo conocemos, recordamos, decidimos y nos equivocamos.' },
  { id: 's5', kind: 'recurso', title: 'Biblioteca de la ciencia', desc: 'Lecturas recomendadas y comentadas para profundizar.' },
  { id: 's6', kind: 'recurso', title: 'Para comprender mejor la ciencia', desc: 'Guías, glosarios y herramientas de pensamiento crítico.' },
  { id: 's7', kind: 'recurso', title: 'Acceso abierto al conocimiento', desc: 'Recursos de acceso libre y enlaces a fuentes confiables.' },
  { id: 's8', kind: 'recurso', title: 'La ciencia en imágenes y relatos', desc: 'Divulgación a través de lo visual y lo narrativo.' },
]

export const PUB_CATEGORIES = [
  { id: 'novelas', label: 'Novelas' },
  { id: 'divulgacion', label: 'Divulgación científica' },
  { id: 'relatos', label: 'Relatos breves de ficción' },
  { id: 'ensayos', label: 'Ensayos y artículos académicos' },
  { id: 'colaboraciones', label: 'Colaboraciones' },
]

export const REVIEWS: Review[] = [
  { id: 'r1', title: 'Una defensa lúcida de la razón', source: 'Revista de Cultura Científica', date: 'mayo 2026', about: 'El espíritu de la ciencia', url: '#' },
  { id: 'r2', title: 'Prosa de hondura serena', source: 'Suplemento Literario Nacional', date: 'marzo 2023', about: 'La memoria del agua dulce', url: '#' },
  { id: 'r3', title: 'El mejor punto de entrada a la mente', source: 'Ciencia Hoy', date: 'febrero 2020', about: 'Comprender la mente', url: '#' },
  { id: 'r4', title: 'Riguroso y accesible a la vez', source: 'Cuadernos de Psicología', date: 'noviembre 2021', about: 'Cognición y conocimiento', url: '#' },
]

export const BG_TONES = {
  'Bone cálido': { page: '#F8F6F1', surface: '#FFFFFF', surface2: '#F2EFE8', hair: 'rgba(28,26,23,0.12)', hairSoft: 'rgba(28,26,23,0.07)' },
  'Blanco puro': { page: '#FFFFFF', surface: '#FFFFFF', surface2: '#F4F4F3', hair: 'rgba(28,26,23,0.13)', hairSoft: 'rgba(28,26,23,0.08)' },
  'Gris piedra': { page: '#EFEDE8', surface: '#F9F8F5', surface2: '#E6E3DC', hair: 'rgba(28,26,23,0.13)', hairSoft: 'rgba(28,26,23,0.08)' },
} as const

export const ACCENTS = {
  '#A8623B': { soft: '#C0784E', deep: '#834829', darkSoft: '#D4916A' },
  '#6E7A5E': { soft: '#849070', deep: '#55604A', darkSoft: '#9CA68A' },
  '#B5503C': { soft: '#C76A54', deep: '#8E3E2E', darkSoft: '#D88B74' },
  '#1C1A17': { soft: '#46423a', deep: '#000000', darkSoft: '#6A635A' },
} as const

export const FONTS = {
  'Newsreader': "'Newsreader', Georgia, serif",
  'Cormorant Garamond': "'Cormorant Garamond', Georgia, serif",
  'Spectral': "'Spectral', Georgia, serif",
  'Fraunces': "'Fraunces', Georgia, serif",
} as const
