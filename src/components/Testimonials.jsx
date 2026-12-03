import { commitments } from '../data/content.js'

/* Commitments in the first person, set as a letter rather than as quotations:
   no one is quoted without their consent, so the section states the working
   habits those references would describe, and signs itself. */
const titled = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export default function Testimonials() {
  return (
    <section className="section" id="testimonials">
      <div className="wrap">
        <h2 className="head" data-reveal>
          {commitments.heading}
        </h2>
        <p className="tlist__note" data-reveal style={{ '--rd': '80ms' }}>
          {commitments.note}
        </p>
        <div className="tlist">
          {commitments.items.map((t, i) => (
            <article className="tcard" key={t.label} data-reveal style={{ '--rd': `${i * 80}ms` }}>
              <p>
                <b className="tcard__label">{titled(t.label)}.</b> {t.line}
              </p>
            </article>
          ))}
        </div>
        <p className="tlist__sign" data-reveal>
          <b>Felix Odhiambo</b>
          <span>Software &amp; IT systems engineer · references available on request</span>
        </p>
      </div>
    </section>
  )
}