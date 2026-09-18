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
  legal: {
    license: string
    integrity: string
    participation: string
    privacy: string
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
      'Página oficial del psicólogo, científico cognitivo y escritor Luis Diego Guillén, dedicada a explorar la ciencia, el pensamiento crítico y la cognición, acercando el conocimiento científico tanto a la vida cotidiana como al debate público. Su propósito es contribuir a una mejor comprensión de cómo construimos conocimiento, evaluamos la evidencia y tomamos decisiones en un mundo complejo, mediante una comunicación rigurosa, clara y abierta al diálogo democrático.',
    heroFeaturedTitle: 'El espíritu de la ciencia',
    heroFeaturedSlug: 'el-espiritu-de-la-ciencia',
    // Alt del retrato del hero: identifica a la persona, no solo el tipo de
    // imagen (WCAG 1.1.1 — "retrato del autor" no dice de quién es).
    heroImageLabel: `Retrato de ${SITE.name}`,
    news: NEWS,
    stats: STATS,
    articlesEyebrow: 'Lecturas',
    publicationsEyebrow: 'Obra',
    summaEyebrow: 'Proyecto',
    summaTitle: 'Summa _Scientiae_',
    summaLead:
      'Un proyecto de divulgación y alfabetización científica dirigido a fortalecer la comprensión pública de la ciencia como forma de _conocimiento_, práctica social y herramienta para decidir mejor.',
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
    // Mismo criterio que heroImageLabel: nombrar a la persona, no solo describir la foto.
    portraitLabel: `Retrato de ${SITE.name}`,
    portrait: '/images/autor.webp',
    articlesCta: 'Leer sus artículos',
    publicationsCta: 'Ver publicaciones',
  },
  summa: {
    eyebrow: 'El proyecto',
    title: 'Summa _Scientiae_',
    intro:
      'Un proyecto de divulgación y alfabetización científica dirigido a fortalecer la comprensión pública de la ciencia como forma de _conocimiento_, práctica social y herramienta para decidir mejor.',
    areas: SUMMA_AREAS,
    resourcesTitle: 'Recursos y bibliotecas',
  },
  footer: {
    eyebrow: 'Página oficial',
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
    legal:
      'Este espacio nace de una convicción simple: comprender la ciencia es también una forma de comprender el mundo. Su propósito es contribuir a una comprensión más rigurosa y accesible del conocimiento científico, con énfasis en el libre examen de las ideas, la claridad conceptual, el pensamiento crítico y el diálogo democrático. Se trata, por tanto, de un proyecto independiente, sin financiamiento externo ni compromisos comerciales. Licencia de contenido: Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0). Este material puede ser compartido únicamente con fines educativos, académicos y de investigación no comercial, siempre que se mantenga íntegro y se cite la fuente original. No se permite su modificación ni su uso con fines comerciales.',
    integrity:
      'Aviso de integridad científica: Este contenido está destinado a la divulgación científica y la alfabetización crítica. No se autoriza su uso para la divulgación de información pseudocientífica o descontextualizada.',
  },
  contact: {
    eyebrow: 'Conversemos',
    title: 'Contáctenos',
    intro:
      '¿Le apasionan la ciencia, el pensamiento crítico y la divulgación del conocimiento tanto como a nosotros?<br /><br />Este espacio ha sido creado para el intercambio respetuoso de las ideas. Le invitamos a formar parte de esta comunidad de aprendizaje y conversación científica con sus preguntas, aportes y sugerencias.',
    policy:
      'No se permiten ataques personales, hostigamiento, lenguaje discriminatorio, desinformación maliciosa ni spam. Cuidamos el intercambio.',
  },
  legal: {
    license: `<h2>Licencia de contenido</h2>
<p>Todo el contenido se publica bajo licencia <strong>Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)</strong>. Queda prohibido el uso comercial, la modificación y la divulgación pseudocientífica o descontextualizada del material.</p>`,
    integrity: `<h2>Integridad científica</h2>
<p>Este sitio se compromete con la veracidad, la trazabilidad de las fuentes y la corrección de errores. La divulgación nunca sustituye a la evidencia: cuando algo es incierto, se dice.</p>`,
    participation: `<h2>Política de participación y convivencia</h2>
<p><em>Última actualización: 26 de mayo de 2026.</em></p>
<p>Este sitio constituye un espacio de divulgación científica, reflexión crítica, creación narrativa y alfabetización cultural orientado al intercambio respetuoso de ideas en pro de la ciencia como vehículo para el bienestar de la gran familia humana.</p>
<p>En virtud de ello, la participación de las personas lectoras es bienvenida y forma parte integral de la vocación educativa y conversacional de este proyecto. Por lo anterior, se espera de toda persona participante una conducta basada en la cortesía, la buena fe argumentativa y el respeto hacia las demás personas, tanto usuarias como autoras y colaboradoras.</p>
<h3>1. Principios de participación</h3>
<p>El diálogo crítico, el desacuerdo respetuoso y razonado así como el libre intercambio de perspectivas son bienvenidos y considerados parte esencial de una cultura democrática sustentada en el pensamiento científico. Sin embargo, no debe pasarse por alto que la libertad de expresión y participación no ampara conductas destinadas a degradar, hostigar, amenazar o sabotear el diálogo.</p>
<p>La crítica fundamentada a ideas, teorías o contenidos publicados es legítima y será bienvenida; las agresiones y descalificaciones dirigidas contra las personas no lo serán. Por lo anterior, no se admitirán intervenciones que incluyan:</p>
<ul>
<li>Insultos, ataques personales o descalificaciones.</li>
<li>Burlas degradantes, provocaciones hostiles o ridiculización sistemática de otras personas participantes.</li>
<li>Acoso, hostigamiento o intimidación.</li>
<li>Lenguaje deshumanizante, discriminatorio o humillante.</li>
<li>Difusión intencionalmente engañosa de pseudociencia o desinformación presentada de mala fe.</li>
<li>Tergiversación intencional de argumentos ajenos.</li>
<li>Mensajes provocativos reiterados de contenido disruptivo, agresivo o fuera de contexto.</li>
<li>Intentos deliberados de deteriorar el ambiente de conversación o impedir el intercambio constructivo.</li>
<li>Spam, publicidad no autorizada o promociones ajenas al propósito educativo y divulgativo del presente sitio.</li>
</ul>
<h3>2. Naturaleza del contenido</h3>
<p>Los contenidos publicados en este sitio incluyen artículos de divulgación científica, materiales educativos, podcasts, narrativa, ensayos, multimedia y otros recursos intelectuales y culturales a tono con la promoción del pensamiento crítico, el análisis racional y la alfabetización.</p>
<p>La existencia de espacios de discusión en el presente proyecto no implica que todas las opiniones posean el mismo respaldo empírico, metodológico o académico.</p>
<h3>3. Moderación</h3>
<p>La administración del sitio se reserva el derecho de moderar, editar o eliminar comentarios que:</p>
<ul>
<li>Incumplan las normas indicadas en la presente Política.</li>
<li>Afecten negativamente la calidad del intercambio de ideas.</li>
</ul>
<p>En casos de infracción reiterada tras apercibimiento o de conducta disruptiva grave, podrá restringirse temporal o permanente la participación de determinadas personas usuarias.</p>
<h3>4. Espíritu de la comunidad</h3>
<p>Este proyecto aspira a construir una comunidad basada en la curiosidad intelectual, el aprendizaje mutuo, la conversación reflexiva y el más alto respeto a la dignidad de las personas y los derechos humanos.</p>
<p>Se invita por ello a las personas participantes a contribuir con preguntas, argumentos, observaciones, aportes y perspectivas que enriquezcan el diálogo colectivo y fortalezcan la construcción del conocimiento científico como lo que siempre ha sido y será: una empresa humana, crítica, democrática y profundamente colaborativa.</p>`,
    privacy: `<h2>Política de privacidad y protección de datos</h2>
<p><em>Última actualización: 26 de mayo de 2026.</em></p>
<p>Gracias por visitar este sitio web. En www.luisdiegoguillen.com nos apasionan la ciencia, el pensamiento crítico, la alfabetización científica y la transparencia. Por ello, la protección de sus datos personales constituye un compromiso fundamental de este proyecto.</p>
<p>La presente Política de privacidad y protección de datos explica cómo recopilamos, utilizamos, almacenamos y protegemos la información que usted facilita mediante formularios de contacto, suscripción y otros espacios de interacción disponibles en este sitio.</p>
<h3>1. Responsable del tratamiento de los datos</h3>
<ul>
<li><strong>Sitio web:</strong> www.luisdiegoguillen.com</li>
<li><strong>Titular responsable:</strong> M.Sc. Luis Diego Guillén Martínez</li>
<li><strong>Correo de contacto:</strong> info@luisdiegoguillen.com</li>
</ul>
<h3>2. Principios generales</h3>
<p>El tratamiento de los datos personales se realiza conforme a los principios de:</p>
<ul>
<li>Legalidad.</li>
<li>Transparencia.</li>
<li>Minimización de datos.</li>
<li>Confidencialidad.</li>
<li>Seguridad.</li>
<li>Uso responsable y proporcional de la información.</li>
</ul>
<h3>3. Fundamentación legal</h3>
<p>La presente Política se inspira en estándares internacionales de protección de datos personales, incluyendo el Reglamento General de Protección de Datos de la Unión Europea (GDPR), así como en la legislación vigente de la República de Costa Rica.</p>
<h3>4. Datos personales que recopilamos</h3>
<p>Únicamente se recopila la información mínima necesaria para interactuar con las personas usuarias y brindar los servicios y contenidos propios de este proyecto. Dependiendo de la interacción realizada, podremos recopilar:</p>
<ul>
<li><strong>Datos de identificación:</strong> nombre y seudónimo utilizado por la persona participante.</li>
<li><strong>Datos de contacto:</strong> dirección de correo electrónico proporcionada voluntariamente.</li>
<li><strong>Datos técnicos y de navegación:</strong> dirección IP, cookies técnicas, información básica del navegador y del dispositivo utilizado, y datos analíticos anonimizados utilizados exclusivamente para comprender el alcance y recepción de los contenidos publicados.</li>
</ul>
<p>No recopilamos deliberadamente datos sensibles innecesarios ni información ajena a los fines legítimos de este sitio.</p>
<h3>5. Finalidad del tratamiento de los datos</h3>
<p>Los datos personales aportados serán utilizados única y exclusivamente para:</p>
<ul>
<li><strong>Responder consultas y comentarios:</strong> procesar y responder preguntas, observaciones, sugerencias o reportes enviados voluntariamente.</li>
<li><strong>Enviar boletines y contenidos:</strong> compartir artículos, novedades, materiales educativos, recursos de divulgación científica y publicaciones relacionadas con los temas de interés del proyecto, únicamente cuando la persona usuaria haya otorgado su consentimiento expreso mediante suscripción voluntaria.</li>
<li><strong>Seguridad y funcionamiento técnico:</strong> prevenir usos indebidos de la plataforma, detectar actividad maliciosa, filtrar correo no deseado y mantener la seguridad general del sitio web.</li>
<li><strong>Estadísticas generales de uso:</strong> comprender de manera no invasiva cuáles contenidos resultan más consultados o útiles para las personas usuarias, con fines exclusivamente editoriales y de mejora del proyecto.</li>
</ul>
<p>Los datos personales no serán vendidos, alquilados ni comercializados bajo ninguna circunstancia.</p>
<h3>6. Fundamento legal y consentimiento</h3>
<p>La presente Política se fundamenta en:</p>
<ul>
<li>La Ley N.° 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales de la República de Costa Rica.</li>
<li>Su reglamentación vigente.</li>
<li>Principios internacionales de protección de datos inspirados en el Reglamento General de Protección de Datos de la Unión Europea (GDPR).</li>
</ul>
<p>El tratamiento de datos personales se realiza bajo el consentimiento libre, informado y explícito de la persona usuaria. Al utilizar formularios, casillas de suscripción o mecanismos de contacto de este sitio, usted declara conocer y aceptar los términos de esta Política. El consentimiento podrá retirarse en cualquier momento.</p>
<h3>7. Conservación de los datos</h3>
<ul>
<li><strong>Datos de consultas y contacto:</strong> se conservarán únicamente durante el tiempo razonablemente necesario para atenderlas adecuadamente.</li>
<li><strong>Datos de personas suscriptoras:</strong> se conservarán mientras la persona usuaria permanezca inscrita voluntariamente en la lista de distribución o hasta que solicite su eliminación.</li>
</ul>
<h3>8. Compartición de datos con terceros</h3>
<p>No vendemos, alquilamos ni cedemos datos personales a terceras personas o entidades con fines comerciales o publicitarios. No obstante, el sitio puede utilizar herramientas tecnológicas de terceros indispensables para su funcionamiento, tales como:</p>
<ul>
<li>Servicios de alojamiento web.</li>
<li>Herramientas de análisis estadístico.</li>
<li>Servicios de correo electrónico y boletines.</li>
<li>Sistemas de seguridad y protección contra spam.</li>
</ul>
<p>Estas herramientas operan bajo sus propias políticas de privacidad y estándares de protección de datos.</p>
<h3>9. Derechos de las personas usuarias</h3>
<p>Toda persona usuaria tiene derecho a ejercer control sobre sus datos personales. En virtud de lo anterior, cuando lo estime pertinente podrá:</p>
<ul>
<li><strong>Acceso:</strong> conocer qué información personal conserva este sitio sobre usted.</li>
<li><strong>Rectificación:</strong> solicitar la corrección o actualización de información inexacta o desactualizada.</li>
<li><strong>Cancelación y eliminación:</strong> solicitar la eliminación de sus datos personales cuando así lo considere pertinente.</li>
<li><strong>Oposición o retiro del consentimiento:</strong> retirar su consentimiento o darse de baja de comunicaciones electrónicas de forma inmediata. A tal fin, todos los boletines enviados incluyen un mecanismo sencillo de desinscripción.</li>
</ul>
<p>Para ejercer cualquiera de estos derechos, puede enviar un mensaje indicando en el asunto "Derechos de privacidad" a: <a href="mailto:info@luisdiegoguillen.com">info@luisdiegoguillen.com</a>. Las solicitudes razonables serán atendidas a la brevedad posible y conforme a las capacidades técnicas y obligaciones legales aplicables.</p>
<h3>10. Cookies y tecnologías similares</h3>
<p>Este sitio puede utilizar cookies o tecnologías equivalentes con fines técnicos, estadísticos y funcionales. Las cookies empleadas no tienen como finalidad la vigilancia invasiva, la comercialización de perfiles personales ni el rastreo abusivo de la actividad de las personas usuarias. Como persona usuaria, usted podrá en todo momento modificar o bloquear el uso de cookies desde la configuración de su navegador.</p>
<h3>11. Seguridad de la información</h3>
<p>El presente sitio adopta medidas razonables de seguridad técnica y administrativa para proteger la información contra accesos no autorizados, alteraciones indebidas, pérdida o uso abusivo. Sin embargo, ningún sistema digital puede garantizar seguridad absoluta.</p>
<h3>12. Participación pública y comentarios</h3>
<p>Los espacios de comentarios y participación disponibles en este sitio poseen naturaleza pública. Se recomienda no compartir información personal sensible dentro de dichos espacios. La participación en la plataforma se encuentra regulada además por las normas de convivencia y participación comunitaria establecidas por este proyecto en su política de Participación y convivencia.</p>
<h3>13. Cambios en la presente Política</h3>
<p>Nos reservamos el derecho de modificar o actualizar la presente Política para adaptarla a cambios legales, normativos, tecnológicos o editoriales. Cualquier modificación sustancial será publicada oportunamente en esta misma página junto con su correspondiente fecha de actualización.</p>
<h3>14. Contacto</h3>
<p>Para consultas relacionadas con privacidad, protección de datos o ejercicio de derechos vinculados a información personal, puede escribir a <a href="mailto:info@luisdiegoguillen.com">info@luisdiegoguillen.com</a>.</p>`,
  },
}
