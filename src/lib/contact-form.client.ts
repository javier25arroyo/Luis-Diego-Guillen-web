// Wiring compartido para los formularios de contacto/comentarios/boletín
// (src/pages/contacto.astro, src/components/ConversationForm.astro y
// src/pages/suscribase.astro).
//
// Cada raíz marcada con [data-contact-form] o [data-subscribe-form] debe
// contener:
//   [data-form]     el <form>, con un contenedor .cf-turnstile dentro
//   [data-success]  mensaje a mostrar cuando el envío tuvo éxito
//   [data-error]    mensaje a mostrar cuando falla (oculto por defecto)
// El botón de envío es el único button[type="submit"] del form.
//
// Turnstile se renderiza en modo explícito porque las páginas usan Astro View
// Transitions: el widget debe volver a montarse en cada astro:page-load, no
// solo en la carga inicial del documento.

declare global {
  interface Window {
    turnstile?: {
      render: (container: Element, options: { sitekey: string }) => string
      reset: (widgetId: string) => void
    }
    onTurnstileReady?: () => void
  }
}

const widgetIds = new WeakMap<Element, string>()

function renderTurnstileWidgets(): void {
  if (!window.turnstile) return
  document.querySelectorAll<HTMLElement>('.cf-turnstile[data-sitekey]').forEach((el) => {
    if (widgetIds.has(el)) return
    const sitekey = el.dataset.sitekey
    if (!sitekey) return
    widgetIds.set(el, window.turnstile!.render(el, { sitekey }))
  })
}

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileReady'
let nearForm: IntersectionObserver | undefined

/**
 * api.js (28 KB de terceros) se pide solo cuando un formulario llega a 800 px
 * de la vista: antes salía en todas las páginas, también en las que no tienen
 * ninguno o en las que nadie baja hasta el del pie. El margen da tiempo a que
 * el reto invisible termine antes de que la persona escriba; si aun así no hay
 * token, el envío avisa (ERROR_MESSAGES.turnstile).
 */
function renderTurnstileWidgetsWhenReady(): void {
  nearForm?.disconnect()
  const widgets = document.querySelectorAll('.cf-turnstile[data-sitekey]')
  if (!widgets.length) return
  nearForm = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      nearForm?.disconnect()
      loadTurnstile()
    },
    { rootMargin: '800px' },
  )
  widgets.forEach((el) => nearForm!.observe(el))
}

/**
 * En la primera carga api.js puede no estar listo todavía; en navegaciones
 * posteriores (View Transitions) ya está y `window.turnstile` existe.
 *
 * Si aún no cargó, se apoya en el callback `onload` del propio script, pero
 * ese callback se rinde en silencio si no nos encuentra ~1 s después de
 * terminar de cargar. Por eso el poll de abajo queda como red de seguridad:
 * sin límite de intentos, se detiene solo cuando `window.turnstile` aparece;
 * nunca abandona en silencio.
 */
function loadTurnstile(): void {
  if (window.turnstile) {
    renderTurnstileWidgets()
    return
  }
  window.onTurnstileReady = renderTurnstileWidgets
  if (!document.querySelector(`script[src="${TURNSTILE_SRC}"]`)) {
    const script = document.createElement('script')
    script.src = TURNSTILE_SRC
    script.async = true
    document.head.appendChild(script)
  }
  const id = window.setInterval(() => {
    if (!window.turnstile) return
    renderTurnstileWidgets()
    window.clearInterval(id)
  }, 100)
}

function resetTurnstile(root: Element): void {
  const el = root.querySelector<HTMLElement>('.cf-turnstile[data-sitekey]')
  const widgetId = el && widgetIds.get(el)
  if (widgetId) window.turnstile?.reset(widgetId)
}

const ERROR_MESSAGES: Record<string, string> = {
  validation: 'Revise los campos: falta información o el correo no es válido.',
  turnstile: 'No pudimos verificar que es una persona. Inténtelo de nuevo.',
  send: 'El mensaje no se pudo enviar. Inténtelo de nuevo en unos minutos.',
  save: 'No se pudo guardar la suscripción. Inténtelo de nuevo en unos minutos.',
}
const DEFAULT_ERROR = 'Ocurrió un error inesperado. Inténtelo de nuevo.'

// Varias páginas inicializan los formularios en cada astro:page-load. Con dos
// manejadores, un clic enviaría dos veces el mismo token de Turnstile, que es
// de un solo uso, y el servidor lo rechazaría.
const initializedForms = new WeakSet<Element>()

function initForm(root: Element, endpoint: string): void {
  const form = root.querySelector<HTMLFormElement>('[data-form]')
  const success = root.querySelector<HTMLElement>('[data-success]')
  const error = root.querySelector<HTMLElement>('[data-error]')
  const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]')
  if (!form || !success || initializedForms.has(form)) return
  initializedForms.add(form)

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (error) error.hidden = true

    const data = new FormData(form)
    if (!String(data.get('cf-turnstile-response') ?? '')) {
      if (error) {
        error.textContent = ERROR_MESSAGES.turnstile
        error.hidden = false
      }
      return
    }

    const originalLabel = submit?.textContent ?? ''
    if (submit) {
      submit.disabled = true
      submit.textContent = 'Enviando…'
    }

    try {
      const res = await fetch(endpoint, { method: 'POST', body: data })
      const payload = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (res.ok && payload?.ok) {
        form.hidden = true
        success.hidden = false
        return
      }
      if (error) {
        error.textContent = ERROR_MESSAGES[payload?.error ?? ''] ?? DEFAULT_ERROR
        error.hidden = false
      }
    } catch {
      if (error) {
        error.textContent = DEFAULT_ERROR
        error.hidden = false
      }
    } finally {
      resetTurnstile(root)
      if (submit) {
        submit.disabled = false
        submit.textContent = originalLabel
      }
    }
  })
}

export function initContactForms(): void {
  renderTurnstileWidgetsWhenReady()
  document.querySelectorAll('[data-contact-form]').forEach((root) => initForm(root, '/api/contact'))
}

export function initSubscribeForms(): void {
  renderTurnstileWidgetsWhenReady()
  document.querySelectorAll('[data-subscribe-form]').forEach((root) => initForm(root, '/api/subscribe'))
}
