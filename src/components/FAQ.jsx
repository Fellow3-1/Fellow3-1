import { faq } from '../data/content.js'

/* Question-format answers: this is the section answer engines quote.
   Rows on the page with space between them; the answer opens beneath the
   question on the same left edge. */
export default function FAQ() {
  return (
    <section className="section" id="faq">
      <div className="wrap">
        <h2 className="head" data-reveal>
          {faq.heading}
        </h2>
        <p className="writing__note" data-reveal style={{ '--rd': '80ms' }}>
          {faq.note}
        </p>
        <div className="posts">
          {faq.items.map((it, i) => (
            <details className="post" key={it.q} data-reveal style={{ '--rd': `${i * 60}ms` }}>
              <summary>
                <span className="post__title post__title--q">{it.q}</span>
              </summary>
              <div className="post__body">
                <p>{it.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}