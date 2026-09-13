import { NAV, NEWS, SITE, STATS, SUMMA_AREAS } from '../data/constants'

export interface NavItem {
  id: string
  label: string
  to: string
}

export interface NewsItem {
  id: string
  date: string
  text: string
  // Ruta interna ("/articulos/…") o URL externa; sin valor, la noticia es solo texto.
  href?: string
}

export interface StatItem {
  value: string
  label: string
}

export interface SummaAreaItem {
  id: string
  kind: 'entrada' | 'recurso'
  title: string
  desc: string
  image?: string
}

export interface FooterLink {
  label: string
  to: string
}

export interface FooterColumn {
  title: string
  links: FooterLink[]
}

export interface FooterFeature {
  label: string
  to: string
  icon: 'book' | 'headphones' | 'play'
}

export interface SiteContent {
  siteName: string
  roles: string
  tagline: string
  email: string
  license: string
  nav: NavItem[]
  home: {
    heroEyebrow: string
    heroTitle: string
    heroLead: string
    heroFeaturedTitle: string
    heroFeaturedSlug: string
    heroImageLabel: string
    news: NewsItem[]
    stats: StatItem[]
    articlesEyebrow: string
    publicationsEyebrow: string
    summaEyebrow: string
    summaTitle: string
    summaLead: string
    podcastsEyebrow: string
    multimediaEyebrow: string
    newsletterEyebrow: string
    newsletterTitle: string
    newsletterLead: string
  }
  author: {
    eyebrow: string
    name: string
    intro: string[]
    stats: StatItem[]
    signatureLabel: string
    portraitLabel: string
    portrait?: string
    articlesCta: string
    publicationsCta: string
  }
  summa: {
    eyebrow: string
    title: string
    intro: string
    areas: SummaAreaItem[]
    resourcesTitle: string
  }
  footer: {
    eyebrow: string
    summary: string
    features: FooterFeature[]
    columns: FooterColumn[]
    subscribeLabel: string
    emailLabel: string
    legal: string
    integrity: string
  }
  contact: {
    eyebrow: string
    title: string
    intro: string
    policy: string
  }
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  siteName: SITE.name,
  roles: SITE.roles,
  tagline: SITE.tagline,
  email: SITE.email,
  license: SITE.license,
  nav: NAV.map((item) => ({
    id: item.id,
    label: item.label,
    to: item.id === 'inicio' ? '/' : `/${item.id}`,
  })),
  home: {
    heroEyebrow: SITE.roles,
    heroTitle: 'Pensar la ciencia\npara comprender\n_el mundo_',
    heroLead:
      'Una revista digital del pensamiento científico: psicología, divulgación, alfabetización cultural y diálogo democrático. Comprender la ciencia para comprender el mundo.',
    heroFeaturedTitle: 'El espíritu de la ciencia',
    heroFeaturedSlug: 'el-espiritu-de-la-ciencia',
    heroImageLabel: 'retrato del autor',
    news: NEWS,
    stats: STATS,
    articlesEyebrow: 'Lecturas',
    publicationsEyebrow: 'Obra',
    summaEyebrow: 'Proyecto',
    summaTitle: 'Summa _Scientiae_',
    summaLead:
      'Un proyecto de divulgación y alfabetización científica: fortalecer la comprensión pública de la ciencia como forma de _conocimiento_, práctica social y herramienta para decidir mejor.',
    podcastsEyebrow: 'Escuchar',
    multimediaEyebrow: 'Ver',
    newsletterEyebrow: 'Manténgase al día',
    newsletterTitle: 'Reciba cada nueva lectura',
    newsletterLead:
      'Artículos, episodios y publicaciones, directo a su correo. Sin ruido, sin uso comercial de sus datos.',
  },
  author: {
    eyebrow: 'El autor',
    name: SITE.name,
    intro: [
      'Psicólogo, científico cognitivo y escritor. Su trabajo se sitúa en el cruce entre la psicología del conocimiento, la divulgación científica y la alfabetización cultural.',
      'A lo largo de su trayectoria ha defendido una idea madre: _comprender la ciencia ayuda a comprender el mundo_. No como una colección de datos, sino como una forma de pensar crítica, rigurosa y abierta al asombro, capaz de distinguir el conocimiento confiable del prejuicio, la desinformación y el pensamiento mágico.',
      'Es el impulsor del proyecto Summa Scientiae, dedicado a fortalecer la comprensión pública de la ciencia como práctica social y herramienta para tomar decisiones informadas.',
    ],
    stats: STATS,
    signatureLabel: SITE.name,
    portraitLabel: 'retrato del autor',
    portrait: '/images/autor.webp',
    articlesCta: 'Leer sus artículos',
    publicationsCta: 'Ver publicaciones',
  },
  summa: {
    eyebrow: 'El proyecto',
    title: 'Summa _Scientiae_',
    intro:
      'Un proyecto de divulgación y alfabetización científica orientado a fortalecer la comprensión pública de la ciencia como forma de _conocimiento_, práctica social y herramienta para tomar decisiones informadas.',
    areas: SUMMA_AREAS.map((area) => ({
      ...area,
      kind: area.kind as 'entrada' | 'recurso',
    })),
    resourcesTitle: 'Recursos y bibliotecas',
  },
  footer: {
    eyebrow: 'Revista digital',
    summary:
      `${SITE.tagline}. Psicología, ciencia cognitiva, divulgación y _pensamiento crítico_ para leer el mundo con mayor claridad.`,
    features: [
      { label: 'Obra publicada', to: '/publicaciones', icon: 'book' },
      { label: 'Conversaciones', to: '/podcasts', icon: 'headphones' },
      { label: 'Archivo multimedia', to: '/multimedia', icon: 'play' },
    ],
    columns: [
      {
        title: 'Explorar',
        links: [
          { label: 'Artículos', to: '/articulos' },
          { label: 'Publicaciones', to: '/publicaciones' },
          { label: 'Podcasts', to: '/podcasts' },
          { label: 'Multimedia', to: '/multimedia' },
          { label: 'Reseñas', to: '/resenas' },
        ],
      },
      {
        title: 'Proyecto',
        links: [
          { label: 'Summa Scientiae', to: '/summa' },
          { label: 'El autor', to: '/autor' },
          { label: 'Contáctenos', to: '/contacto' },
          { label: 'Suscríbase', to: '/suscribase' },
        ],
      },
      {
        title: 'El sitio',
        links: [
          { label: 'Mapa del sitio', to: '/mapa' },
          { label: 'Política del sitio', to: '/politica' },
          { label: 'Privacidad', to: '/politica' },
          { label: 'Participación', to: '/politica' },
        ],
      },
    ],
    subscribeLabel: 'Suscríbase',
    emailLabel: 'Escribir',
    // Getter, no valor fijo: en Cloudflare Workers el reloj esta congelado en 0
    // mientras se evalua el modulo, asi que calcular el anio aqui de forma directa
    // producia "© 1970" en todas las paginas. Con un getter se resuelve al leerlo,
    // ya en tiempo de peticion, cuando el reloj es real.
    get legal() {
      return `© ${new Date().getFullYear()} ${SITE.name}. Contenido bajo licencia ${SITE.license}.`
    },
    integrity:
      'Aviso de integridad científica: prohibido el uso comercial, la modificación o la divulgación pseudocientífica o descontextualizada de este contenido.',
  },
  contact: {
    eyebrow: 'Conversemos',
    title: 'Contáctenos',
    intro:
      'El _diálogo crítico_ y el desacuerdo razonado son bienvenidos. Escriba para conversar, preguntar o proponer.',
    policy:
      'No se permiten ataques personales, hostigamiento, lenguaje discriminatorio, desinformación maliciosa ni spam. Cuidamos el intercambio.',
  },
}
