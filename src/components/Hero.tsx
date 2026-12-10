import { useEffect, useState } from 'react'
import { brand, hero } from '../data/content'
import { useTheme } from '../theme'
import Arrow from './Arrow'

const TYPED = 'whoami'

export default function Hero() {
  const [typed, setTyped] = useState(() => {
    /* the initial render already respects reduced motion; no effect needed */
    const reduced =
      document.documentElement.classList.contains('reduce') ||
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    return reduced ? TYPED : ''
  })
  const [theme] = useTheme()

  /* one terminal keeps typing; everything else respects reduced motion */
  useEffect(() => {
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    if (mq?.matches) return undefined
    let i = 0
    let id = 0
    const type = () => {
      i += 1
      setTyped(TYPED.slice(0, i))
      if (i >= TYPED.length) window.clearInterval(id)
    }
    id = window.setInterval(type, 120)
    /* if the OS setting flips mid-animation, finish the word immediately */
    const onChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return
      window.clearInterval(id)
      setTyped(TYPED)
    }
    mq?.addEventListener?.('change', onChange)
    return () => {
      window.clearInterval(id)
      mq?.removeEventListener?.('change', onChange)
    }
  }, [])

  const nameLetters = 'Felloh'.split('')
  const versionLetters = '3.1'.split('')
  const night = theme === 'dark'

  /* warm the opposite theme's skyline the moment this one is settled: the
     first flip then swaps between cached, already-decoded WebPs instead of
     stalling on a cold fetch (both crops are tiny). Skipped where the Image
     constructor is unavailable (the jsdom smoke harness). */
  useEffect(() => {
    if (typeof window.Image !== 'function') return
    const opposite = night ? 'assets/hero-skyline-day' : 'assets/window-nairobi'
    for (const src of [`${opposite}.webp`, `${opposite}-mobile.webp`]) {
      const img = new window.Image()
      img.decoding = 'async'
      img.src = src
    }
  }, [night])

  return (
    <section className="hero" id="top">
      <div className="wrap">
        <div className="hero__top">
          <div className="hero__inner">
            <p className="hero__prompt" data-reveal aria-label={`${brand.name.toLowerCase().replace(' ', '')}@nairobi ~ % ${TYPED}`}>
              <b>{brand.name.toLowerCase().replace(' ', '')}@nairobi</b> ~ %{' '}
              <span className="hero__typed">{typed}</span>
            </p>
            <h1 className="hero__name" data-reveal aria-label="Felloh 3.1">
              <span aria-hidden="true">
                {nameLetters.map((c, i) => (
                  <span className="ltr" style={{ '--i': i }} key={i}>
                    {c}
                  </span>
                ))}
              </span>{' '}
              <i aria-hidden="true">
                {versionLetters.map((c, i) => (
                  <span className="ltr" style={{ '--i': i + 7 }} key={i}>
                    {c}
                  </span>
                ))}
              </i>
            </h1>
            <p className="hero__tag" data-reveal>
              {hero.tagline}
            </p>
            <p className="hero__note" data-reveal>
              {hero.note}
            </p>
            <p className="hero__now" data-reveal>
              <strong>{hero.now.lead}</strong> {hero.now.status}
            </p>
            <div className="hero__links" data-reveal>
              {hero.links.map((l) => (
                <a key={l.label} className="alink" href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel={l.href.startsWith('http') ? 'noreferrer' : undefined}>
                  {l.label}
                  <Arrow />
                </a>
              ))}
            </div>
          </div>

          <figure className="polaroid" data-reveal>
            <picture>
              {/* the polaroid is ~420 CSS px wide: 960 px covers 2x DPI at a
                  quarter of the bytes the 2560 px original cost */}
              <source srcSet="assets/polaroid-960.webp" type="image/webp" />
              <img
                src="assets/polaroid-960.jpg"
                alt="Low-poly Joker bust, the site's muse"
                width="960"
                height="540"
                loading="eager"
                decoding="async"
              />
            </picture>
            <figcaption>the muse_</figcaption>
          </figure>
        </div>

        {/* the strip follows the theme: skyline by day, interchange by night */}
        <figure className="hero__strip" data-reveal>
          <picture>
            {/* phones get a taller, art-directed crop instead of a letterbox
                slice of the desktop band */}
            <source
              media="(max-width: 700px)"
              srcSet={night ? 'assets/window-nairobi-mobile.webp' : 'assets/hero-skyline-day-mobile.webp'}
              type="image/webp"
            />
            <source
              srcSet={night ? 'assets/window-nairobi.webp' : 'assets/hero-skyline-day.webp'}
              type="image/webp"
            />
            <source
              media="(max-width: 700px)"
              srcSet={night ? 'assets/window-nairobi-mobile.jpg' : 'assets/hero-skyline-day-mobile.jpg'}
              type="image/jpeg"
            />
            <img
              src={night ? 'assets/window-nairobi.jpg' : 'assets/hero-skyline-day.jpg'}
              alt={night ? 'Nairobi’s interchange at night, light trails looping through the dark' : 'The Nairobi skyline on a clear day'}
              width={night ? 1376 : 928}
              height="360"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <figcaption>
            {night
              ? 'nairobi, after lights-out. The window view, roughly · EAT UTC+3'
              : 'nairobi, daytime. The office window view, roughly · EAT UTC+3'}
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
