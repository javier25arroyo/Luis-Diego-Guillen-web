import { useEffect, useRef } from 'react'

interface RevealProps {
  children: React.ReactNode
  delay?: number
  className?: string
  as?: keyof React.JSX.IntrinsicElements
}

export function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }: RevealProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let done = false
    const reveal = () => { if (done) return; done = true; el.classList.add('in') }
    const force = () => { el.style.transition = 'none'; el.style.opacity = '1'; el.style.transform = 'none' }

    const r = el.getBoundingClientRect()
    const inView = r.top < (window.innerHeight || 800) + 80
    let io: IntersectionObserver | undefined
    let fb: ReturnType<typeof setTimeout>

    if (inView) {
      fb = setTimeout(reveal, delay)
    } else {
      try {
        io = new IntersectionObserver((entries) => {
          entries.forEach((e) => { if (e.isIntersecting) { setTimeout(reveal, delay); io?.unobserve(el) } })
        }, { threshold: 0.12 })
        io.observe(el)
      } catch { /* no IO */ }
      fb = setTimeout(reveal, 500 + delay)
    }
    const safety = setTimeout(force, 1100 + delay)
    return () => { io?.disconnect(); clearTimeout(fb); clearTimeout(safety) }
  }, [delay])

  const Comp = Tag as React.ElementType
  return <Comp ref={ref} className={`reveal anim ${className}`}>{children}</Comp>
}
