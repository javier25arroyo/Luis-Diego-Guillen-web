interface IconProps {
  name: string
  size?: number
  className?: string
  style?: React.CSSProperties
}

const paths: Record<string, React.ReactNode> = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>,
  arrow: <><path d="M5 12h14" /><path d="m13 5 7 7-7 7" /></>,
  arrowLeft: <><path d="M19 12H5" /><path d="m11 5-7 7 7 7" /></>,
  play: <><polygon points="6 4 20 12 6 20 6 4" /></>,
  headphones: <><path d="M3 14v-2a9 9 0 0 1 18 0v2" /><rect x="3" y="14" width="4" height="6" rx="1" /><rect x="17" y="14" width="4" height="6" rx="1" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  external: <><path d="M14 5h5v5" /><path d="M19 5 10 14" /><path d="M19 13v6H5V5h6" /></>,
  menu: <><path d="M3 6h18" /><path d="M3 12h18" /><path d="M3 18h18" /></>,
  close: <><path d="M6 6 18 18" /><path d="M18 6 6 18" /></>,
  book: <><path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2z" /><path d="M8 3v18" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
  chevron: <><path d="m6 9 6 6 6-6" /></>,
  spark: <><path d="M12 3v18" /><path d="M3 12h18" /><path d="m6 6 12 12" /><path d="m18 6-12 12" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></>,
  moon: <><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></>,
}

export function Icon({ name, size = 18, className = '', style }: IconProps) {
  const s = { width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, ...style }
  return (
    <svg viewBox="0 0 24 24" style={s} className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  )
}
