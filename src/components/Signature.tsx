import { useEffect, useId, useRef } from 'react'
import type { CSSProperties } from 'react'
import styles from './Signature.module.css'

const SIGNATURE_STROKES = [
  'M244 286 C142 398 149 611 288 686 C421 758 621 610 826 358 C906 260 1004 126 944 91 C880 54 768 187 653 357 C546 515 445 688 282 865 C226 926 202 904 274 849 C394 757 548 656 708 574',
  'M163 717 C391 657 617 609 844 535 C1033 473 1236 355 1454 146',
  'M944 226 C841 361 710 548 562 794 C520 864 523 817 590 728 C721 555 827 388 942 126',
  'M1000 224 L763 560 L1040 309 L852 594 L1182 223 L955 500 L1253 316',
  'M164 717 C382 693 613 638 845 567 C1038 508 1193 440 1233 446 C1282 454 1194 487 1041 530 C846 586 656 631 492 669',
  'M934 612 C1067 570 1188 517 1253 469 C1298 436 1283 382 1254 393',
]

export interface SignatureProps {
  duration?: number
  delay?: number
  triggerOnView?: boolean
  threshold?: number
  once?: boolean
  className?: string
  style?: React.CSSProperties
  strokeWidth?: number
  label?: string
  ariaHidden?: boolean
}

export function Signature({
  duration = 3,
  delay = 0,
  triggerOnView = true,
  threshold = 0.35,
  once = true,
  className = '',
  style = {},
  strokeWidth = 14,
  label = 'Firma del autor',
  ariaHidden = false,
}: SignatureProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const maskId = useId().replace(/:/g, '')

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add(styles.inView)
      return
    }

    if (!triggerOnView) {
      el.classList.add(styles.inView)
      return
    }

    let observer: IntersectionObserver | undefined
    try {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              el.classList.add(styles.inView)
              if (once && observer) observer.disconnect()
            } else if (!once) {
              el.classList.remove(styles.inView)
            }
          }
        },
        { threshold }
      )
      observer.observe(el)
    } catch {
      el.classList.add(styles.inView)
    }

    return () => observer?.disconnect()
  }, [triggerOnView, threshold, once])

  const revealStrokeWidth = Math.max(strokeWidth * 1.7, 24)
  const emphasisRevealStrokeWidth = Math.max(strokeWidth * 2, 28)
  const visibleStrokeWidth = strokeWidth * 0.23
  const emphasisVisibleStrokeWidth = strokeWidth * 0.29

  const customStyle = {
    ...style,
    ['--sig-duration' as string]: `${duration}s`,
    ['--sig-delay' as string]: `${delay}s`,
    ['--sig-stroke-width' as string]: strokeWidth,
  } as CSSProperties

  return (
    <div
      ref={wrapRef}
      className={`${styles.wrap} ${className}`}
      style={customStyle}
      role="img"
      aria-label={ariaHidden ? undefined : label}
      aria-hidden={ariaHidden || undefined}
    >
      <svg
        className={styles.svg}
        viewBox="0 0 1517 1037"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
      >
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse">
            <rect width="1517" height="1037" fill="black" />
            <g className={styles.maskStrokes}>
              {SIGNATURE_STROKES.map((stroke, index) => (
                <path
                  key={`mask-${index}`}
                  d={stroke}
                  fill="none"
                  stroke="white"
                  strokeWidth={index === 1 || index === 4 ? emphasisRevealStrokeWidth : revealStrokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1000}
                  style={{ ['--i' as string]: index } as CSSProperties}
                />
              ))}
            </g>
          </mask>
        </defs>

        <rect className={styles.ink} width="1517" height="1037" fill="currentColor" mask={`url(#${maskId})`} />

        <g className={styles.penStrokes} aria-hidden="true">
          {SIGNATURE_STROKES.map((stroke, index) => (
            <path
              key={`stroke-${index}`}
              d={stroke}
              fill="none"
              stroke="currentColor"
              strokeWidth={index === 1 || index === 4 ? emphasisVisibleStrokeWidth : visibleStrokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1000}
              vectorEffect="non-scaling-stroke"
              style={{ ['--i' as string]: index } as CSSProperties}
            />
          ))}
        </g>

        <circle className={styles.penTip} r="12" cx="1254" cy="393" fill="currentColor" aria-hidden="true" />
      </svg>
    </div>
  )
}
