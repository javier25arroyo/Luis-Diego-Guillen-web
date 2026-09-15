/**
 * Filtro por categoría + paginación del lado del cliente para las páginas de
 * listado. El HTML del servidor incluye TODOS los ítems (bueno para SEO); este
 * script solo mejora la experiencia mostrando/ocultando y paginando.
 */
interface ListOptions {
  gridSel: string
  itemSel: string
  pageSize: number
  pagerSel?: string
  emptySel?: string
  chipSel?: string
  matchAttr?: string
}

interface ListApi {
  setFilter: (value: string) => void
}

const ALL = '__all__'

export function setupList(opts: ListOptions): ListApi {
  const grid = document.querySelector<HTMLElement>(opts.gridSel)
  if (!grid) return { setFilter: () => {} }

  const items = Array.from(grid.querySelectorAll<HTMLElement>(opts.itemSel))
  const pager = opts.pagerSel ? document.querySelector<HTMLElement>(opts.pagerSel) : null
  const empty = opts.emptySel ? document.querySelector<HTMLElement>(opts.emptySel) : null
  const matchAttr = opts.matchAttr || 'data-cat'

  // Filtro inicial opcional renderizado por el servidor (p. ej. desde `?cat=`).
  let filter = grid.dataset.initialFilter || ALL
  let page = 1

  const filtered = () =>
    filter === ALL ? items : items.filter((it) => (it.getAttribute(matchAttr) || '') === filter)

  function render() {
    const list = filtered()
    const totalPages = Math.max(1, Math.ceil(list.length / opts.pageSize))
    if (page > totalPages) page = totalPages
    items.forEach((it) => {
      it.hidden = true
    })
    const start = (page - 1) * opts.pageSize
    list.slice(start, start + opts.pageSize).forEach((it) => {
      it.hidden = false
    })
    if (empty) empty.hidden = list.length > 0
    renderPager(totalPages)
  }

  function renderPager(totalPages: number) {
    if (!pager) return
    if (totalPages <= 1) {
      pager.innerHTML = ''
      return
    }
    const parts: string[] = []
    const btnBase =
      'font-mono text-sm h-10 rounded-token border flex items-center justify-center gap-2 transition-all'
    parts.push(
      `<button data-page="prev" class="${btnBase} px-4"${page <= 1 ? ' disabled' : ''} style="border-color:var(--hairline);background:transparent;color:var(--ink-2);opacity:${page <= 1 ? '0.35' : '1'};cursor:${page <= 1 ? 'default' : 'pointer'}">anterior</button>`,
    )
    for (let n = 1; n <= totalPages; n++) {
      const active = n === page
      parts.push(
        `<button data-page="${n}" class="${btnBase} w-10" style="border-color:${active ? 'var(--ink)' : 'var(--hairline)'};background:${active ? 'var(--ink)' : 'transparent'};color:${active ? 'var(--page)' : 'var(--ink-2)'}">${n}</button>`,
      )
    }
    parts.push(
      `<button data-page="next" class="${btnBase} px-4"${page >= totalPages ? ' disabled' : ''} style="border-color:var(--hairline);background:transparent;color:var(--ink-2);opacity:${page >= totalPages ? '0.35' : '1'};cursor:${page >= totalPages ? 'default' : 'pointer'}">siguiente</button>`,
    )
    pager.innerHTML = `<div class="flex items-center justify-center gap-2 mt-14 flex-wrap">${parts.join('')}</div>`
    pager.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-page')!
        const total = Math.max(1, Math.ceil(filtered().length / opts.pageSize))
        if (val === 'prev') page = Math.max(1, page - 1)
        else if (val === 'next') page = Math.min(total, page + 1)
        else page = Number(val)
        render()
        grid!.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    })
  }

  const api: ListApi = {
    setFilter(value: string) {
      filter = value || ALL
      page = 1
      render()
    },
  }

  if (opts.chipSel) {
    const chips = Array.from(document.querySelectorAll<HTMLElement>(opts.chipSel))
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('chip-active'))
        chip.classList.add('chip-active')
        api.setFilter(chip.getAttribute('data-value') || ALL)
      })
    })
  }

  render()
  return api
}
