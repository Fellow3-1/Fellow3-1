import { hero } from '../data/content.js'
import Arrow from './Arrow.jsx'

/* The first screen answers the first question in large type: who, and what
   they do. One supporting sentence under the name, one quiet availability
   line, one action. The window view beside it is the stage (see App.jsx). */
export default function Hero() {
  return (
    <section className="section hero" id="top">
      <div className="wrap">
        <h1 className="hero__name" data-reveal>
          Felix Odhiambo
        </h1>
        <p className="hero__tag" data-reveal style={{ '--rd': '90ms' }}>
          {hero.tagline}
        </p>
        <p className="hero__note" data-reveal style={{ '--rd': '160ms' }}>
          {hero.note}
        </p>
        <p className="hero__now" data-reveal style={{ '--rd': '220ms' }}>
          {hero.now.status}
        </p>
        <div className="hero__actions" data-reveal style={{ '--rd': '280ms' }}>
          <a className="btn" href="#contact">
            Start a conversation
          </a>
          <p className="hero__links">
            {hero.links.map((l) => (
              <a
                key={l.label}
                className="alink"
                href={l.href}
                target={l.href.startsWith('http') ? '_blank' : undefined}
                rel={l.href.startsWith('http') ? 'noreferrer' : undefined}
              >
                {l.label}
                <Arrow />
              </a>
            ))}
          </p>
        </div>
      </div>
    </section>
  )
}