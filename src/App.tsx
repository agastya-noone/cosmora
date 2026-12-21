import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'

const container = 'mx-auto w-[calc(100%-40px)] max-w-[1280px] sm:w-[calc(100%-80px)] lg:w-[calc(100%-144px)]'
const meta = 'font-mono text-xs uppercase tracking-[.16em]'
const action = 'group inline-flex min-h-12 items-center justify-center gap-3 px-5 text-center font-mono text-sm uppercase tracking-[.06em] transition-[background-color,border-color,box-shadow,translate] duration-300 motion-safe:active:translate-y-px [&>svg]:transition-transform motion-safe:hover:[&>svg]:translate-x-1 motion-safe:focus-visible:[&>svg]:translate-x-1'
const primary = `${action} bg-[#c4b5fa] text-[#18122b] hover:bg-[#e0d5ff] hover:shadow-[0_0_22px_#b7a8f345] focus-visible:outline-orbit`
const outline = `${action} border border-[#514a70] bg-night/45 text-starlight hover:border-orbit hover:bg-[#19152a] hover:shadow-[0_0_18px_#b7a8f320] focus-visible:border-orbit`
const cardInteraction = 'transition-[translate,border-color,box-shadow] duration-300 hover:border-orbit/80 hover:shadow-[0_9px_26px_#050610b3,0_0_20px_#b7a8f324] focus-visible:border-orbit focus-visible:outline-orbit motion-safe:[@media(hover:hover)]:hover:-translate-y-1'
const artMotion = 'transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.045] motion-safe:group-focus-visible:scale-[1.045]'

const decks = [
  { title: 'Black Holes & Singularities', image: 'black-hole', crop: 'object-[50%_42%]', tint: '#d7ab83', subtitle: 'Beyond the point of no return.' },
  { title: 'Stars & Stellar Evolution', image: 'sun', crop: 'object-[50%_39%]', tint: '#db9a83', subtitle: 'The lives and deaths of stars.' },
  { title: 'Exoplanets & Alien Worlds', image: 'trappist', crop: 'object-[50%_55%]', tint: '#b0b8ea', subtitle: 'Worlds around other suns.' },
  { title: 'Galaxies & Nebulae', image: 'pillars', crop: 'object-[50%_26%]', tint: '#b7a8f3', subtitle: 'Islands of stars and clouds of dust.' },
  { title: 'Moons & Planetary Systems', image: 'saturn', crop: 'object-[50%_46%]', tint: '#d5c49b', subtitle: 'The intricate architecture of orbits.' },
  { title: 'Cosmic Phenomena', image: 'nebula', crop: 'object-[50%_40%]', tint: '#a3c9e9', subtitle: 'Light from the universe’s most dramatic events.' },
  { title: 'Space Missions & Exploration', image: 'voyager', crop: 'object-[50%_33%]', tint: '#bec6db', subtitle: 'The instruments that carry our curiosity.' },
  { title: 'Physicists & Laws of the Universe', image: 'relativity', crop: 'object-[50%_57%]', tint: '#c4b5fa', subtitle: 'The ideas that gave the universe shape.' },
]

const entities = [
  { name: 'Sagittarius A*', category: 'Black Holes', code: 'BH–001', image: 'black-hole', deck: 0, summary: 'The black hole at our galactic centre.', detail: 'At the heart of the Milky Way lies a black hole roughly four million times the mass of the Sun. In 2022, the Event Horizon Telescope released the first image of the bright material surrounding its shadow.' },
  { name: 'TRAPPIST-1', category: 'Exoplanets', code: 'EX–014', image: 'trappist', deck: 2, summary: 'Seven worlds around one star.', detail: 'Seven known rocky planets circle this small, cool red dwarf about 40 light-years away. Astronomers detected them by measuring tiny dips in starlight as the planets passed in front of the star.' },
  { name: 'Voyager 1', category: 'Exploration', code: 'MS–007', image: 'voyager', deck: 6, summary: 'Humanity’s distant messenger.', detail: 'Launched in 1977, Voyager 1 flew past Jupiter and Saturn before crossing into interstellar space in 2012. Its Golden Record carries sounds and images from Earth.' },
  { name: 'The Pillars of Creation', category: 'Galaxies & Nebulae', code: 'NB–003', image: 'pillars', deck: 3, summary: 'Where stars are born.', detail: 'These towers of gas and dust in the Eagle Nebula are stellar nurseries. Infrared observations reveal young stars that visible light cannot easily see through the dust.' },
  { name: 'Neutron Stars', category: 'Stellar Evolution', code: 'ST–021', image: 'neutron', deck: 1, summary: 'Matter at its most extreme.', detail: 'When certain massive stars collapse, they leave behind a city-sized remnant with more mass than the Sun. Some sweep beams across Earth and appear to pulse.' },
  { name: 'Event Horizon Telescope', category: 'Observatories', code: 'OB–002', image: 'telescope', deck: 6, summary: 'An Earth-sized eye on the sky.', detail: 'The Event Horizon Telescope links radio observatories across the world. Combining their measurements makes it possible to resolve structures that no single dish could see.' },
  { name: 'General Relativity', category: 'Laws of Nature', code: 'PH–001', image: 'relativity', deck: 7, summary: 'Gravity as the curvature of spacetime.', detail: 'Matter and energy curve spacetime, and that curvature governs how objects and light move. The theory predicts black holes, gravitational waves, and the bending of light.' },
  { name: 'Albert Einstein', category: 'Physicists', code: 'PH–002', image: 'einstein', deck: 7, summary: 'The physicist who reshaped gravity.', detail: 'Einstein published his field equations for general relativity in 1915, changing how physicists understand space, time, and gravity.' },
  { name: 'Saturn', category: 'Planetary Systems', code: 'PS–006', image: 'saturn', deck: 4, summary: 'The jewel of the outer Solar System.', detail: 'Saturn’s rings are made mainly of countless pieces of water ice. Voyager 1 passed the planet in 1980, returning close views of the rings and the moon Titan.' },
  { name: 'Gravitational Waves', category: 'Cosmic Phenomena', code: 'CP–005', image: 'nebula', deck: 5, summary: 'Ripples traveling through spacetime.', detail: 'Compact objects such as black holes and neutron stars can produce detectable gravitational waves as they spiral together. These signals reveal events that may be difficult to observe with light alone.' },
  { name: 'The Milky Way', category: 'Galaxies', code: 'GX–001', image: 'galaxy', deck: 3, summary: 'Our home among the galaxies.', detail: 'Our Sun orbits within the disk of a barred spiral galaxy. The Solar System lies far from its crowded centre, in a region called the Orion Spur.' },
]

const links: [number, number, string][] = [
  [0, 5, 'The Event Horizon Telescope imaged the shadow of Sagittarius A*.'],
  [5, 6, 'The telescope’s observations can test predictions from general relativity close to a black hole.'],
  [6, 7, 'Albert Einstein developed general relativity.'],
  [4, 9, 'Two neutron stars spiraling together generate gravitational waves.'],
  [9, 6, 'General relativity predicts that changing gravitational fields can produce waves.'],
  [8, 2, 'Voyager 1 flew past Saturn in 1980.'],
  [2, 10, 'Voyager 1 crossed into interstellar space but remains inside the Milky Way.'],
  [10, 0, 'Sagittarius A* is at the centre of the Milky Way.'],
  [10, 3, 'The Pillars of Creation lie within the Milky Way’s Eagle Nebula.'],
  [10, 1, 'TRAPPIST-1 is one of the Milky Way’s nearby planetary systems.'],
]

const journeys = [
  { title: 'Into the Darkness', subtitle: 'Exploring Black Holes', image: 'black-hole', stops: [0, 5, 6] },
  { title: 'Our Cosmic Origins', subtitle: 'From the Big Bang to Galaxies', image: 'deep-field', stops: [10, 3, 4], intro: 'The early universe expanded and cooled. Gravity drew matter together, eventually forming galaxies like our own. This journey follows what happened next, from stellar nurseries to the remnants of massive stars.' },
  { title: 'Humanity Beyond Earth', subtitle: 'The Story of Space Exploration', image: 'voyager', stops: [2, 8, 5] },
]

const pad = (value: number) => String(value).padStart(2, '0')
const related = (id: number) => links.flatMap(([a, b, text]) => a === id ? [{ id: b, text }] : b === id ? [{ id: a, text }] : [])

function findThread(start: number, end: number) {
  const queue = [[start]]
  const visited = new Set([start])
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i]
    const last = path[path.length - 1]
    if (last === end) return path
    for (const next of related(last)) {
      if (!visited.has(next.id)) {
        visited.add(next.id)
        queue.push([...path, next.id])
      }
    }
  }
  return []
}

type IconName = 'arrow' | 'diagonal' | 'search' | 'down' | 'close' | 'link' | 'menu'

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, string> = {
    arrow: 'M3 8h11m-4-4 4 4-4 4', diagonal: 'M4 12 12 4M5 4h7v7',
    search: 'M11 11l3 3M12 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    down: 'M8 2v11m-4-4 4 4 4-4', close: 'm4 4 8 8m0-8-8 8',
    link: 'M6 10l4-4m-5 6-1 1a2 2 0 0 1-3-3l3-3a2 2 0 0 1 3 0m4-3 1-1a2 2 0 0 1 3 3l-3 3a2 2 0 0 1-3 0',
    menu: 'M2 4h12M2 8h12M2 12h12',
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
}

function Emblem({ size = 29 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none" className="shrink-0"><circle cx="16" cy="16" r="10.6" stroke="currentColor" strokeWidth=".65"/><ellipse cx="16" cy="16" rx="15" ry="5.1" transform="rotate(-40 16 16)" stroke="currentColor" strokeWidth=".75"/><path d="M16 7c.5 6 3 8.5 9 9-6 .5-8.5 3-9 9-.5-6-3-8.5-9-9 6-.5 8.5-3 9-9Z" fill="currentColor"/><circle cx="27" cy="6" r="1.4" fill="currentColor"/></svg>
}

function Wordmark() {
  return <a href="#top" aria-label="COSMORA home" className="inline-flex min-h-11 w-fit items-center gap-2.5 text-starlight"><span className="text-orbit"><Emblem /></span><span className="font-display text-[29px] leading-none font-semibold tracking-[.16em]">COSMORA</span></a>
}

function ArtFallback({ className }: { className: string }) {
  const id = useId()
  return <svg aria-hidden="true" data-art-fallback viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className={className}>
    <defs>
      <radialGradient id={`${id}-space`}>
        <stop stopColor="#312653" /><stop offset="1" stopColor="#080a13" />
      </radialGradient>
      <radialGradient id={`${id}-dust`}>
        <stop stopColor="#f1eef8" /><stop offset=".22" stopColor="#b7a8f3" stopOpacity=".85" /><stop offset="1" stopColor="#514a70" stopOpacity="0" />
      </radialGradient>
    </defs>
    <path fill={`url(#${id}-space)`} d="M0 0h400v240H0z" />
    {starlights.map(({ x, y, radius, alpha }, i) => <circle key={i} cx={x * 4} cy={y * 2.4} r={radius * .58} fill="#f1eef8" opacity={alpha} />)}
    <g transform="rotate(-24 200 120)">
      <ellipse cx="200" cy="120" rx="132" ry="43" fill={`url(#${id}-dust)`} />
      <ellipse cx="200" cy="120" rx="110" ry="28" fill="none" stroke="#b7a8f3" strokeOpacity=".22" />
      <ellipse cx="200" cy="120" rx="83" ry="18" fill="none" stroke="#f1eef8" strokeOpacity=".22" />
      <circle cx="200" cy="120" r="2" fill="#f1eef8" />
    </g>
  </svg>
}

function Art({ name, className = '', priority = false }: { name: string; className?: string; priority?: boolean }) {
  const src = `${import.meta.env.BASE_URL}cosmos/${name}.webp`
  const [failedSrc, setFailedSrc] = useState<string>()
  // The atlas reuses a small set of local WebPs. Start loading them without waiting for scroll.
  return failedSrc === src
    ? <ArtFallback className={`block ${className}`} />
    : <img src={src} alt="" draggable={false} loading="eager" fetchPriority={priority ? 'high' : 'auto'} onError={() => setFailedSrc(src)} className={`block ${className}`} />
}

const starlights = Array.from({ length: 75 }, (_, i) => ({
  x: ((i * 127 + 23) % 1009) / 10.09,
  y: ((i * i * 19 + i * 79 + 11) % 503) / 5.03,
  radius: i % 17 === 0 ? 1.55 : i % 4 === 0 ? 0.95 : 0.5,
  alpha: i % 4 === 0 ? 0.74 : 0.36,
}))

function Starfield({ className, layer = 'all' }: { className: string; layer?: 'near' | 'far' | 'all' }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice">{starlights.map(({ x, y, radius, alpha }, i) => (layer === 'all' || (layer === 'near' ? i % 4 === 0 : i % 4 !== 0)) && <circle key={i} cx={x * 10} cy={y * 5} r={radius} fill={i % 4 === 0 ? '#b5a4ff' : '#d9dfff'} opacity={alpha} />)}</svg>
}

function SectionHeading({ number, label, children }: { number: string; label: string; children: ReactNode }) {
  return <>
    <p className={`${meta} mb-3 flex items-center gap-3 text-orbit`}><span className="h-px w-6 bg-orbit/65" /> {number} / {label}</p>
    <h2 className="font-display text-[clamp(2.55rem,4.6vw,4.65rem)] leading-[.95] font-medium tracking-[-.035em]">{children}</h2>
  </>
}

function Discovery({ id, onOpen }: { id: number; onOpen: () => void }) {
  const item = entities[id]
  return <button onClick={onOpen} className={`group flex h-full min-w-0 flex-col border border-rule bg-[#0e111d] text-left ${cardInteraction}`}>
    <div className="relative aspect-[1.34] w-full shrink-0 overflow-hidden border-b border-rule bg-[#151726]">
      <Art name={item.image} className={`absolute inset-0 size-full object-cover ${artMotion}`} />
      <div className="absolute inset-0 bg-linear-to-t from-night/45 via-transparent to-night/20" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_25%,#b7a8f326,transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100" />
      <span className={`${meta} absolute top-3 right-3 inline-flex items-center gap-1.5 border border-[#68637d] bg-night/95 px-2 py-1 tracking-[.1em] text-silver tabular-nums`}><span aria-hidden="true" className="size-[3px] rotate-45 bg-orbit" />{item.code}</span>
    </div>
    <div className="flex w-full flex-1 flex-col px-4 pt-4 pb-3">
      <p className={`${meta} flex items-center gap-2 tracking-[.1em] text-orbit`}><span aria-hidden="true" className="hidden h-px w-2 shrink-0 bg-orbit/70 sm:inline-block" />{item.category}</p>
      <h3 className="mt-2 font-display text-[26px] leading-[.95] font-semibold uppercase">{item.name}</h3>
      <p className="mt-2.5 mb-4 text-sm leading-[1.5] text-silver">{item.summary}</p>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-rule pt-3 text-silver"><span className={`${meta} flex items-center gap-2 tracking-[.04em]`}><Icon name="link" size={14} /> {pad(related(id).length)} {related(id).length === 1 ? 'connection' : 'connections'}</span><span className="text-orbit transition-transform group-hover:translate-x-0.5"><Icon name="diagonal" size={15} /></span></div>
    </div>
  </button>
}

function EdgeLight() {
  return <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px origin-left bg-linear-to-r from-transparent via-current to-transparent opacity-0 group-hover:animate-sweep group-focus-visible:animate-sweep motion-reduce:group-hover:opacity-70 motion-reduce:group-focus-visible:opacity-70" />
}

const exampleThread = [0, 5, 6, 7]

function ThreadEdge({ step }: { step: number }) {
  return <div aria-hidden="true" className="relative h-9 w-8 shrink-0 self-center lg:h-8 lg:w-11 xl:w-14">
    <div className="absolute top-1/2 left-1/2 h-8 w-9 -translate-1/2 rotate-90 overflow-hidden lg:w-full lg:rotate-0">
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-linear-to-r from-orbit/65 via-[#e0d5ff] to-orbit/65 shadow-[0_0_9px_#b7a8f3]" />
      <span className="absolute top-1/2 left-1/2 size-[5px] -translate-1/2 rotate-45 border border-orbit bg-[#20183a]" />
      <span data-signal style={{ animationDelay: `${step * 1.2}s` }} className="absolute inset-0 flex animate-signal items-center justify-center opacity-0">
        <span className="h-[3px] w-4 rounded-full bg-linear-to-r from-transparent to-starlight shadow-[0_0_8px_#d9cdff]" />
      </span>
    </div>
  </div>
}

function Modal({ title, label, children, close }: { title: string; label: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const previousTitle = useRef(title)
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    dialog?.showModal()
    dialog?.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    if (previousTitle.current !== title) {
      previousTitle.current = title
      heading.current?.focus()
      if (ref.current) ref.current.scrollTop = 0
    }
  }, [title])

  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); close() }} onClick={(event) => { if (event.target === event.currentTarget) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close() } }} className="fixed inset-0 m-auto max-h-[88dvh] w-[calc(100%-32px)] max-w-[740px] overflow-auto border border-[#544c75] bg-panel text-starlight shadow-[0_20px_110px_#000] backdrop:bg-[#050610]/85">
    <div className="p-5 sm:p-8">
      <div className="mb-6 flex justify-between gap-3 border-b border-rule pb-5">
        <div><p className={`${meta} mb-2 text-orbit`}>{label}</p><h2 ref={heading} tabIndex={-1} id="dialog-title" className="font-display text-4xl leading-none font-medium sm:text-5xl">{title}</h2></div>
        <button onClick={close} aria-label="Close dialog" className="grid size-11 shrink-0 place-items-center border border-rule text-silver hover:border-orbit hover:text-starlight"><Icon name="close" /></button>
      </div>
      {children}
    </div>
  </dialog>
}

type View = { kind: 'search' | 'thread' | 'sources' | 'explorer' } | { kind: 'entity' | 'deck' | 'journey'; id: number }
const navigation = [{ title: 'Explore', href: '#explore' }, { title: 'Decks', href: '#decks' }, { title: 'Journeys', href: '#journeys' }, { title: 'About', href: '#about' }]
const targets = [['120+', 'Cosmic entities'], ['350+', 'Connections'], ['08', 'Knowledge decks'], ['03', 'Guided journeys']]

export default function App() {
  const [view, setView] = useState<View | null>(null)
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState(false)
  const [activeAnchor, setActiveAnchor] = useState(() => window.location.hash)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(7)
  const [thread, setThread] = useState(exampleThread)
  const [chapter, setChapter] = useState(0)
  const heroArt = useRef<HTMLDivElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const overlayTrigger = useRef<HTMLElement>(null)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        heroArt.current?.style.setProperty('--parallax', `${motion.matches ? 0 : Math.max(0, Math.min(window.scrollY * .035, 21))}px`)
      })
    }
    window.addEventListener('scroll', update, { passive: true })
    motion.addEventListener('change', update)
    update()
    return () => {
      window.removeEventListener('scroll', update)
      motion.removeEventListener('change', update)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const syncAnchor = () => setActiveAnchor(window.location.hash)
    window.addEventListener('hashchange', syncAnchor)
    return () => window.removeEventListener('hashchange', syncAnchor)
  }, [])

  useEffect(() => {
    if (!menu) return
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenu(false); menuButton.current?.focus() }
    }
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onDesktop = () => { if (desktop.matches) setMenu(false) }
    window.addEventListener('keydown', onEscape)
    desktop.addEventListener('change', onDesktop)
    return () => {
      window.removeEventListener('keydown', onEscape)
      desktop.removeEventListener('change', onDesktop)
    }
  }, [menu])

  const open = (next: View) => {
    if (!view && document.activeElement instanceof HTMLElement) overlayTrigger.current = document.activeElement
    setView(next)
  }
  const openFromMenu = (next: View) => {
    overlayTrigger.current = menuButton.current
    setMenu(false)
    setView(next)
  }
  const close = () => {
    setView(null)
    requestAnimationFrame(() => overlayTrigger.current?.focus({ preventScroll: true }))
  }
  const entity = (id: number) => open({ kind: 'entity', id })
  const search = () => { setQuery(''); setMenu(false); open({ kind: 'search' }) }
  const openJourney = (id: number) => { setChapter(0); open({ kind: 'journey', id }) }
  const normalize = (text: string) => text.trim().toLowerCase().replace(/[–—]/g, '-')
  const result = entities.map((item, id) => ({ ...item, id })).filter((item) => normalize(`${item.name} ${item.category} ${item.code}`).includes(normalize(query)))
  const jumpLabel = `${meta} inline-flex min-h-11 items-center gap-2 text-orbit transition-colors hover:text-starlight focus-visible:text-starlight active:text-silver`
  const navState = 'transition-colors hover:text-orbit focus-visible:text-orbit active:text-starlight aria-[current=location]:text-orbit'

  return <>
    <a href="#explore" className="sr-only z-30 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:bg-night focus:p-3">Skip to the discoveries</a>
    <div id="top" className="relative isolate overflow-hidden">
      <div ref={heroArt} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 bg-[#080b16] [--parallax:0px]">
        <Art name="galaxy" priority className="absolute inset-0 size-full translate-y-(--parallax) object-cover object-[65%_center] sm:object-[center_49%]" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_82%_52%,#b7a8f319,transparent_42%),radial-gradient(ellipse_at_59%_89%,#514a7038,transparent_41%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,#080a13_1%,#080a13e6_20%,#080a1377_57%,#080a1340_100%),linear-gradient(0deg,#080a13_0%,transparent_34%,transparent_83%,#080a13a8_100%)] md:bg-[linear-gradient(90deg,#080a13_0%,#080a13bd_21%,#080a1340_51%,transparent_78%),linear-gradient(0deg,#080a13_0%,#080a1370_11%,transparent_34%,transparent_84%,#080a1370_100%)]" />
      <Starfield layer="far" className="pointer-events-none absolute inset-0 -z-10 size-full opacity-55 motion-safe:animate-twinkle" />
      <Starfield layer="near" className="pointer-events-none absolute inset-0 -z-10 size-full opacity-70 motion-safe:animate-stardrift" />
      <header className="relative z-10 border-b border-[#aab0e2]/15">
        <div className={`${container} flex min-h-[76px] items-center justify-between gap-4`}>
          <Wordmark />
          <nav aria-label="Main navigation" className="hidden items-center gap-9 lg:flex">{navigation.map((item) => <a key={item.title} href={item.href} aria-current={activeAnchor === item.href ? 'location' : undefined} className={`relative flex min-h-11 items-center font-mono text-sm tracking-[.08em] text-silver uppercase after:absolute after:inset-x-0 after:bottom-1 after:h-px after:bg-current after:opacity-0 after:transition-opacity hover:after:opacity-55 aria-[current=location]:after:opacity-100 ${navState}`}>{item.title}</a>)}</nav>
          <div className="flex items-center gap-1 sm:gap-3">
            <button onClick={search} aria-label="Search the atlas" aria-haspopup="dialog" className="grid size-11 place-items-center border border-transparent text-silver transition-colors hover:border-rule hover:text-orbit focus-visible:text-orbit active:bg-panel"><Icon name="search" size={20} /></button>
            <button type="button" onClick={() => open({ kind: 'explorer' })} className={`${outline} hidden min-h-11 px-4 whitespace-nowrap lg:inline-flex`}>Enter Universe <Icon name="diagonal" size={15} /></button>
            <button ref={menuButton} onClick={() => setMenu(!menu)} aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-expanded={menu} aria-controls="mobile-nav" className="grid size-11 place-items-center border border-rule text-starlight transition-colors hover:border-orbit aria-expanded:border-orbit aria-expanded:text-orbit lg:hidden"><Icon name={menu ? 'close' : 'menu'} /></button>
          </div>
        </div>
        <nav id="mobile-nav" hidden={!menu} aria-label="Mobile navigation" className={`absolute top-full right-0 left-0 border-b border-rule bg-night px-5 py-3 shadow-2xl lg:hidden ${menu ? 'grid' : 'hidden'}`}>{navigation.map((item) => <a key={item.title} onClick={() => setMenu(false)} href={item.href} aria-current={activeAnchor === item.href ? 'location' : undefined} className={`flex min-h-11 items-center border-b border-rule font-mono text-sm text-silver uppercase ${navState}`}>{item.title}</a>)}<button type="button" onClick={() => openFromMenu({ kind: 'explorer' })} className={`flex min-h-11 items-center gap-3 text-left font-mono text-sm text-orbit uppercase ${navState}`}>Enter Universe <Icon name="diagonal" size={14} /></button></nav>
      </header>
      <section aria-labelledby="hero-title" className={`${container} relative flex min-h-[585px] flex-col justify-center pt-16 pb-20 sm:min-h-[624px] lg:min-h-[600px]`}>
        <div className="relative z-1 max-w-[850px]">
          <p className={`${meta} mb-6 flex items-center gap-3 text-orbit sm:mb-7`}><span className="h-px w-8 bg-orbit/70" /> AN ATLAS OF THE LIVING UNIVERSE</p>
          <h1 id="hero-title" className="font-display text-[clamp(1.65rem,8vw,5.6rem)] leading-[.88] font-medium tracking-[-.044em] sm:text-[clamp(2.55rem,6.55vw,5.35rem)]"><span className="block">THE UNIVERSE</span><span className="block">IS MORE CONNECTED</span><span className="block text-[#c9bbfa]">THAN YOU THINK.</span></h1>
          <p className="mt-6 max-w-[440px] text-[15px] leading-[1.75] text-[#c4c6d6] sm:mt-7 sm:text-base">An interconnected atlas of cosmic wonders. Explore the stars, discover distant worlds, trace the laws of nature, and uncover the invisible connections that bind our universe together.</p>
          <div className="mt-7 flex flex-wrap gap-3 max-[479px]:[&>a]:w-full max-[479px]:[&>button]:w-full sm:mt-8">
            <button type="button" onClick={() => open({ kind: 'explorer' })} className={primary}>Explore the Universe <Icon name="arrow" /></button>
            <button type="button" onClick={() => openJourney(0)} className={outline}>Take a Guided Journey <Icon name="arrow" /></button>
          </div>
        </div>
        <div aria-hidden="true" className={`${meta} absolute top-[12%] right-0 hidden text-right leading-5 text-[#b4b0cd] lg:block`}><span className="text-orbit">+</span> FIELD / 01<br />RA 00H 42M · DEC +41°</div>
        <div aria-hidden="true" className={`${meta} absolute right-0 bottom-8 hidden border-r border-orbit/50 pr-3 text-right leading-5 text-[#bfbbd7] md:block`}>OBSERVATION 001<br /><span className="text-orbit">SPIRAL GALAXY / ILLUSTRATION</span></div>
        <a href="#atlas-index" className={`${jumpLabel} absolute bottom-3 left-0 gap-3 text-silver`}><Icon name="down" size={15} /> SCROLL TO DISCOVER</a>
      </section>
    </div>

    <section id="atlas-index" aria-label="Illustrative atlas targets" className="border-y border-rule bg-[#0c0e19]">
      <div className={`${container} grid grid-cols-2 md:grid-cols-4`}>
        {targets.map(([number, label], i) => <div key={label} className={`flex min-h-[88px] flex-col justify-center gap-0.5 py-3 pl-4 sm:pl-7 ${i % 2 ? 'border-l border-rule' : ''} ${i > 1 ? 'border-t border-rule md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''}`}><span className="font-mono text-[29px] leading-tight tracking-[-.08em] text-starlight">{number}</span><span className={`${meta} text-silver`}>{label}</span></div>)}
      </div>
    </section>

    <main>
      <section id="explore" tabIndex={-1} className={`${container} scroll-mt-6 pt-15 pb-16 sm:pt-20 sm:pb-22`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
          <div><SectionHeading number="01" label="Featured Discoveries">THE COSMOS, AT A GLANCE.</SectionHeading></div>
          <a href="#decks" className={`${jumpLabel} border-b border-rule`}>Browse the Decks <Icon name="arrow" size={16} /></a>
        </div>
        <div className="grid auto-rows-fr grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">{entities.slice(0, 5).map((item, id) => <Discovery key={item.code} id={id} onOpen={() => entity(id)} />)}</div>
        <p className="mt-5 text-sm text-silver">The atlas figures above are illustrative targets.</p>
      </section>

      <section id="decks" tabIndex={-1} className="scroll-mt-0 border-y border-rule bg-[#0b0d18]">
        <div className={`${container} py-16 sm:py-22`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div><SectionHeading number="02" label="The Collection">EXPLORE THE DECKS.</SectionHeading></div>
            <p className="max-w-[325px] text-sm leading-relaxed text-silver">Eight collections, from the lives of stars to the laws that govern them.</p>
          </div>
          <div className="grid auto-rows-fr grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">{decks.map((deck, id) => <button key={deck.title} onClick={() => open({ kind: 'deck', id })} style={{ '--deck-tint': deck.tint } as CSSProperties} className={`group relative isolate flex min-h-[190px] min-w-0 flex-col justify-between overflow-hidden border border-rule bg-panel p-4 text-left ${cardInteraction}`}>
            <Art name={deck.image} className={`absolute inset-0 -z-20 size-full object-cover ${deck.crop} ${artMotion}`} />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#080a13_0%,#080a13ed_20%,#080a1355_64%,#080a1340_100%)]" />
            <span className="text-(--deck-tint)"><EdgeLight /></span>
            <span className={`${meta} inline-flex w-fit items-center gap-2 border border-[#766c91] bg-night/95 px-2 py-1 text-(--deck-tint)`}><span aria-hidden="true" className="h-px w-2.5 bg-current" />Deck {pad(id + 1)}</span>
            <div className="flex items-end justify-between gap-2"><h3 className="max-w-[290px] font-display text-[27px] leading-none font-semibold uppercase">{deck.title}</h3><span className="text-(--deck-tint) transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"><Icon name="diagonal" /></span></div>
          </button>)}</div>
        </div>
      </section>

      <section id="thread" className="relative isolate overflow-hidden border-b border-rule bg-[radial-gradient(ellipse_at_58%_50%,#20183a_0%,#100e20_45%,#080a13_78%)]">
        <Starfield className="pointer-events-none absolute inset-0 -z-10 size-full opacity-55" />
        <div className={`${container} py-16 sm:py-24`}>
          <div className="mx-auto flex max-w-[750px] flex-col items-center text-center">
            <SectionHeading number="03" label="Pull a Thread">EVERYTHING IS CONNECTED.</SectionHeading>
            <p className="mt-5 max-w-[500px] text-[15px] leading-relaxed text-silver">Choose two seemingly unrelated cosmic discoveries. Follow the invisible thread connecting them.</p>
          </div>
          <div role="group" aria-label="Example path from Sagittarius A* to Albert Einstein" className="mx-auto my-9 flex max-w-5xl flex-col items-center sm:my-12 lg:flex-row lg:items-stretch lg:justify-center">
            {exampleThread.map((id, index) => <div key={id} className="contents">
              {index > 0 && <ThreadEdge step={index - 1} />}
              <button onClick={() => entity(id)} className={`group relative isolate w-full max-w-[340px] min-w-0 flex-1 border border-[#5a4e80] bg-[#151225] text-left shadow-[0_0_26px_#8d65ff20] ${cardInteraction}`}>
                {index > 0 && <span aria-hidden="true" className="absolute top-0 left-1/2 z-10 size-1.5 -translate-1/2 rotate-45 bg-orbit shadow-[0_0_8px_#b7a8f3] lg:top-1/2 lg:left-0" />}
                {index < exampleThread.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-1/2 z-10 size-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-orbit shadow-[0_0_8px_#b7a8f3] lg:top-1/2 lg:right-0 lg:bottom-auto lg:left-auto lg:translate-x-1/2 lg:-translate-y-1/2" />}
                <div className="overflow-hidden"><Art name={entities[id].image} className={`h-24 w-full object-cover sm:h-25 ${artMotion}`} /></div>
                <div className="min-h-[78px] border-t border-[#51456e] p-3"><p className={`${meta} flex justify-between gap-1 text-orbit`}><span>{entities[id].code}</span><span aria-hidden="true">{pad(index + 1)}</span></p><h3 className="mt-1 font-display text-[24px] leading-none font-semibold">{entities[id].name}</h3></div>
              </button>
            </div>)}
          </div>
          <div className="text-center"><button onClick={() => open({ kind: 'thread' })} className={primary}>Discover the Connection <Icon name="arrow" /></button></div>
        </div>
      </section>

      <section id="journeys" tabIndex={-1} className={`${container} scroll-mt-6 py-16 sm:py-22`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><SectionHeading number="04" label="Guided Journeys">FOLLOW YOUR CURIOSITY.</SectionHeading></div>
          <p className="max-w-[310px] text-sm leading-relaxed text-silver">Three curated journeys through the discoveries that changed how we see the universe.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">{journeys.map((item, id) => <button key={item.title} onClick={() => openJourney(id)} className={`group relative isolate flex min-h-[244px] min-w-0 flex-col justify-between gap-8 overflow-hidden border border-rule bg-panel p-5 text-left ${cardInteraction}`}>
          <Art name={item.image} className={`absolute inset-0 -z-20 size-full object-cover ${artMotion}`} />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#080a13_0%,#080a13e6_22%,#080a1370_59%,#080a1333_100%),radial-gradient(ellipse_at_55%_36%,transparent_30%,#080a1388_100%)]" />
          <div className="text-orbit"><EdgeLight /></div>
          <span className={`${meta} inline-flex w-fit items-center gap-2 border border-[#746987] bg-night/95 px-2 py-1 text-orbit`}>Journey <span className="border-l border-[#746987] pl-2 text-sm leading-none text-starlight tabular-nums">{pad(id + 1)}</span></span>
          <div className="flex items-end justify-between gap-2"><div className="min-w-0"><h3 className="font-display text-[clamp(1.75rem,3.5vw,2.3125rem)] leading-[.95] font-semibold">{item.title}</h3><p className="mt-2 text-sm text-silver">{item.subtitle}</p></div><span className="grid size-11 shrink-0 place-items-center border border-[#877ba3] text-orbit transition-colors group-hover:border-orbit group-hover:bg-night group-focus-visible:border-orbit"><Icon name="diagonal" /></span></div>
        </button>)}</div>
      </section>
    </main>

    <footer id="about" tabIndex={-1} className="border-t border-rule bg-[#0b0d17]">
      <div className={`${container} flex flex-col justify-between gap-6 py-10 sm:flex-row sm:items-center`}>
        <div><Wordmark /><p className="mt-2 text-sm leading-relaxed text-silver">An ever-expanding map of everything we know about the cosmos.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-1">{navigation.slice(0, 3).map((item) => <a key={item.title} href={item.href} className={jumpLabel}>{item.title}</a>)}<button onClick={() => open({ kind: 'sources' })} className={jumpLabel}>Sources</button></nav>
      </div>
    </footer>

    {view?.kind === 'search' && <Modal title="Search the atlas" label="COSMORA / INDEX" close={close}>
      <form role="search" onSubmit={(event) => { event.preventDefault(); if (result.length === 1) entity(result[0].id) }}>
        <label htmlFor="atlas-search" className="mb-2 block text-sm text-silver">Entity, category, or catalog number</label>
        <div className="flex items-center gap-2 border border-rule bg-night px-3 text-orbit transition-colors focus-within:border-orbit">
          <Icon name="search" size={20} />
          <input ref={searchInput} id="atlas-search" data-initial-focus type="text" inputMode="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “Voyager” or “Black Holes”" className="min-h-13 min-w-0 flex-1 bg-night px-1 text-sm text-starlight placeholder:text-silver focus-visible:outline-none" />
          {query && <button type="button" onClick={() => { setQuery(''); searchInput.current?.focus() }} aria-label="Clear search" className="grid size-11 shrink-0 place-items-center text-silver hover:text-orbit"><Icon name="close" size={16} /></button>}
        </div>
      </form>
      <p aria-live="polite" className={`${meta} mt-5 mb-2 text-orbit`}>{query.trim() ? `${result.length} ${result.length === 1 ? 'result' : 'results'}` : 'Browse the atlas'}</p>
      {result.length ? <ul className="divide-y divide-rule border-y border-rule">{result.map((item) => <li key={item.code}><button onClick={() => entity(item.id)} className="group flex min-h-14 w-full items-center gap-3 px-2 py-2 text-left text-sm transition-colors hover:bg-night hover:text-orbit focus-visible:text-orbit">
        <span className="min-w-0 flex-1"><span className="block font-medium">{item.name}</span><span className="block text-sm text-silver">{item.category}</span></span><span className={`${meta} shrink-0 text-silver`}>{item.code}</span><span className="text-orbit"><Icon name="diagonal" size={14} /></span>
      </button></li>)}</ul> : <p className="border-y border-rule py-4 text-sm text-silver">No discoveries match that search. Try a name, category, or catalog number.</p>}
    </Modal>}

    {view?.kind === 'entity' && (() => {
      const id = view.id
      const item = entities[id]
      return <Modal title={item.name} label={`${item.category} / ${item.code}`} close={close}>
        <Art key={item.image} name={item.image} className="h-48 w-full border border-rule object-cover sm:h-60" />
        <p className="mt-5 text-sm leading-relaxed text-silver">{item.detail}</p>
        <h3 className={`${meta} mt-6 mb-2 text-orbit`}>Connected discoveries</h3>
        <ul className="divide-y divide-rule">{related(id).map((next) => <li key={next.id}><button onClick={() => entity(next.id)} className="flex min-h-12 w-full items-center justify-between gap-3 text-left text-sm hover:text-orbit"><span>{entities[next.id].name}<span className="mt-1 block text-silver">{next.text}</span></span><Icon name="arrow" /></button></li>)}</ul>
      </Modal>
    })()}

    {view?.kind === 'deck' && <Modal title={decks[view.id].title} label={`Knowledge Deck / ${pad(view.id + 1)}`} close={close}>
      <Art name={decks[view.id].image} className="h-45 w-full object-cover" />
      <p className="my-5 text-sm text-silver">{decks[view.id].subtitle}</p>
      <div className="divide-y divide-rule border-y border-rule">{entities.map((item, id) => item.deck === view.id && <button key={item.code} onClick={() => entity(id)} className="flex min-h-12 w-full items-center justify-between gap-4 text-left text-sm hover:text-orbit">{item.name}<Icon name="arrow" /></button>)}</div>
    </Modal>}

    {view?.kind === 'thread' && <Modal title="Pull a Thread" label="COSMORA / CONNECTIONS" close={close}>
      <form onSubmit={(e) => { e.preventDefault(); setThread(findThread(start, end)) }} className="grid gap-4 sm:grid-cols-2">
        {([{ label: 'Starting discovery', value: start, set: setStart }, { label: 'Ending discovery', value: end, set: setEnd }]).map(({ label, value, set }) => <label key={label} className="grid gap-2 text-sm text-silver">{label}<select value={value} onChange={(e) => set(Number(e.target.value))} className="min-h-12 min-w-0 border border-rule bg-night px-3 text-sm text-starlight">{entities.map((item, id) => <option key={item.code} value={id}>{item.name}</option>)}</select></label>)}
        <button type="submit" className={`${outline} w-fit sm:col-span-2`}>Trace the Thread <Icon name="arrow" /></button>
      </form>
      <div aria-live="polite" className="mt-6 border-t border-rule pt-5">
        {thread.length < 2 ? <p className="text-sm text-silver">{thread.length ? 'Choose two different discoveries to trace a connection.' : 'No connection is catalogued between these discoveries yet.'}</p> : <ol className="ml-2 border-l border-[#66568f]">{thread.map((id, index) => <li key={id} className="relative pb-3 pl-5 last:pb-0"><span className="absolute top-[19px] -left-[4px] size-[7px] rotate-45 bg-orbit" /><button onClick={() => entity(id)} className="flex min-h-11 items-center gap-3 text-left font-display text-[25px] font-semibold hover:text-orbit">{entities[id].name}<Icon name="diagonal" size={14} /></button>{index < thread.length - 1 && <p className="text-sm leading-relaxed text-silver">{related(id).find((next) => next.id === thread[index + 1])?.text}</p>}</li>)}</ol>}
      </div>
    </Modal>}

    {view?.kind === 'journey' && (() => {
      const item = journeys[view.id]
      const stop = entities[item.stops[chapter]]
      return <Modal title={item.title} label={`Guided Journey / ${pad(view.id + 1)}`} close={close}>
        <p className="mb-4 text-sm text-silver">{item.subtitle}</p>
        {item.intro && chapter === 0 && <p className="mb-4 text-sm leading-relaxed text-silver">{item.intro}</p>}
        <Art key={stop.image} name={stop.image} className="h-45 w-full object-cover sm:h-55" />
        <div aria-live="polite"><p className={`${meta} mt-5 text-orbit`}>Chapter {pad(chapter + 1)} / {pad(item.stops.length)}</p><h3 className="mt-2 font-display text-3xl font-semibold">{stop.name}</h3><p className="mt-2 text-sm leading-relaxed text-silver">{stop.detail}</p></div>
        <div className="mt-6 flex flex-wrap gap-3"><button disabled={chapter === 0} onClick={() => setChapter(chapter - 1)} className={`${outline} disabled:cursor-not-allowed disabled:text-[#85849b]`}>Previous</button><button onClick={() => chapter === item.stops.length - 1 ? close() : setChapter(chapter + 1)} className={primary}>{chapter === item.stops.length - 1 ? 'Finish Journey' : 'Next Chapter'} <Icon name="arrow" /></button></div>
      </Modal>
    })()}

    {view?.kind === 'explorer' && <Modal title="Universe Explorer" label="COSMORA / PLACEHOLDER" close={close}>
      <p className="text-sm leading-relaxed text-silver">This is a placeholder for the interactive Universe Explorer. The full spatial atlas and graph navigation are not yet implemented.</p>
      <p className="mt-3 text-sm leading-relaxed text-silver">While it is in development, you can browse the curated discoveries below or trace a connection between two catalogued entities.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href="#explore" onClick={() => setView(null)} className={primary}>Browse Featured Discoveries <Icon name="arrow" /></a>
        <button type="button" onClick={() => open({ kind: 'thread' })} className={outline}>Pull a Thread <Icon name="arrow" /></button>
      </div>
    </Modal>}

    {view?.kind === 'sources' && <Modal title="Sources & Credits" label="COSMORA / REFERENCE" close={close}>
      <p className="mb-4 text-sm leading-relaxed text-silver">The images on this page are illustrations, not telescope observations. Explore the observatories and missions behind the discoveries:</p>
      <ul className="divide-y divide-rule">{[['Event Horizon Telescope', 'https://eventhorizontelescope.org/'], ['NASA — TRAPPIST-1', 'https://science.nasa.gov/exoplanets/trappist1/'], ['NASA — Voyager', 'https://science.nasa.gov/mission/voyager/'], ['ESA / Hubble — Pillars of Creation', 'https://esahubble.org/images/heic1501a/'], ['LIGO — Gravitational Waves', 'https://www.ligo.caltech.edu/page/what-are-gw']].map(([label, href]) => <li key={label}><a href={href} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-between gap-3 text-sm text-orbit hover:text-starlight">{label}<Icon name="diagonal" /></a></li>)}</ul>
    </Modal>}
  </>
}
