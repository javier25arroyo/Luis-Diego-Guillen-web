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
// Turnstile se renderiza en modo explícito (ver <script render=explicit> en
// Layout.astro) porque las páginas usan Astro View Transitions: el widget
// debe volver a montarse en cada astro:page-load, no solo en la carga
// inicial del documento.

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

/**
 * El script de Turnstile (api.js) es `async defer`: en la primera carga de
 * página puede no estar listo todavía cuando corre este módulo. En
 * navegaciones posteriores (View Transitions) ya está cacheado y `window.turnstile`
 * existe de inmediato.
 *
 * Si aún no cargó, se apoya en el callback `onload` del propio script (ver
 * Layout.astro) — pero ese callback se rinde en silencio si no nos encuentra
 * ~1s después de terminar de cargar, y esta función corre recién cuando
 * dispara `astro:page-load` (puede tardar más que eso). Por eso el poll de
 * abajo queda como red de seguridad: sin límite de intentos, se detiene solo
 * cuando `window.turnstile` aparece — nunca abandona en silencio.
 */
function renderTurnstileWidgetsWhenReady(): void {
  if (window.turnstile) {
    renderTurnstileWidgets()
    return
  }
  window.onTurnstileReady = renderTurnstileWidgets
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

function initForm(root: Element, endpoint: string): void {
  const form = root.querySelector<HTMLFormElement>('[data-form]')
  const success = root.querySelector<HTMLElement>('[data-success]')
  const error = root.querySelector<HTMLElement>('[data-error]')
  const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]')
  if (!form || !success) return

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
