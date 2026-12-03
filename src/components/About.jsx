import { about } from '../data/content.js'

/* The profile is a letter: the bio in full ink, the workspace photograph,
   the depth of each skill as plain rows, availability, and the print of the
   muse laid beside it. */
export default function About() {
  return (
    <section className="section" id="about">
      <div className="wrap">
        <h2 className="head" data-reveal>{about.heading}</h2>
        <p className="about__bio" data-reveal style={{ '--rd': '80ms' }}>{about.bio}</p>

        <figure className="about__shot" data-reveal style={{ '--rd': '140ms' }}>
          <picture>
            <source srcSet="assets/intro-desk.webp" type="image/webp" />
            <img
              src="assets/intro-desk.jpg"
              alt="A desk lit by a brass lamp, a laptop open on code, a notebook and a pen"
              width="1376"
              height="768"
              loading="lazy"
              decoding="async"
            />
          </picture>
          <figcaption>an engineer's workspace, most evenings</figcaption>
        </figure>

        <div className="about__grid">
          <div className="depth" data-reveal>
            {about.skills.map((s) => (
              <div className="depth__row" key={s.depth}>
                <span className="cap">{s.depth}</span>
                <p>{s.items}</p>
              </div>
            ))}
          </div>
          <aside>
            <div className="about__card" data-reveal>
              <h3>{about.availability.heading}</h3>
              <ul>{about.availability.lines.map((line) => <li key={line}>{line}</li>)}</ul>
            </div>
            <figure className="polaroid" data-reveal style={{ '--rd': '90ms' }}>
              <picture>
                {/* the polaroid is ~250 CSS px wide: 960 px covers 2x DPI at a
                    quarter of the bytes the 2560 px original cost */}
                <source srcSet="assets/polaroid-960.webp" type="image/webp" />
                <img
                  src="assets/polaroid-960.jpg"
                  alt="Low-poly Joker bust, the site's muse"
                  width="960"
                  height="540"
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <figcaption>the muse</figcaption>
            </figure>
          </aside>
        </div>
      </div>
    </section>
  )
}