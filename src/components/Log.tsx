import { log, caseStudy } from '../data/content'
import Arrow from './Arrow'

/* Derived from the content module itself, so adding, removing or renaming a
   field in src/data/content.js updates this component's contract in the same
   edit — no parallel hand-written interface to drift out of sync. */
type LogEntry = (typeof log.entries)[number]

function FlowArrow() {
  return (
    <svg className="flow__arr" viewBox="0 0 22 12" fill="none" aria-hidden="true">
      <path d="M0 6h18M14 1.5 19 6l-5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Entry({ e }: { e: LogEntry }) {
  return (
    <article className="entry" data-reveal>
      <div className="entry__line">
        <span className="entry__num">{e.num}</span>
        <h3 className="entry__label">{e.label}</h3>
        <span className="entry__meta">
          <b>{e.sector}</b>
          <br />
          {e.client} · {e.when}
        </span>
      </div>

      <div className="entry__main">
        <div>
          <p className="entry__problem">{e.problem}</p>

          <p className="tagrow" aria-label="Stack">
            {e.stack.map((s, i) => (
              <span key={s} style={{ '--n': i }}>
                {s}
              </span>
            ))}
          </p>

          <div className="entry__nums" aria-label="Repository facts">
            {e.numbers.map(([v, k], i) => (
              <div className="entry__num-cell" key={k} style={{ '--n': i }}>
                <b>{v}</b>
                <span>{k}</span>
              </div>
            ))}
          </div>

          <div className="entry__decisions">
            {e.decisions.map((d, i) => (
              <p key={d} style={{ '--n': i }}>
                {d}
              </p>
            ))}
          </div>
        </div>

        <figure className="entry__shot macwin">
          <div className="macwin__chrome" aria-hidden="true">
            <span className="slip__light slip__light--red" />
            <span className="slip__light slip__light--amber" />
            <span className="slip__light slip__light--green" />
            <span className="macwin__title">{e.chrome || 'preview.app'}</span>
          </div>
          <picture>
            <source srcSet={e.img.src.replace(/\.jpg$/, '.webp')} type="image/webp" />
            <img
              src={e.img.src}
              alt={e.img.alt}
              width={e.img.w}
              height={e.img.h}
              loading="lazy"
              decoding="async"
            />
          </picture>
          <figcaption>{e.img.note}</figcaption>
        </figure>
      </div>

      <div className="entry__foot">
        {e.link ? (
          <a className="alink" href={e.link.href} target="_blank" rel="noreferrer">
            {e.link.label}
            <Arrow />
          </a>
        ) : null}
        <details>
          <summary>Architecture</summary>
          <div className="flow">
            <p className="flow__title">Architecture</p>
            <div className="flow__nodes">
              {e.diagram.map(([label, sub], i) => (
                <span key={label} style={{ display: 'contents', '--n': i }}>
                  {i > 0 ? <FlowArrow /> : null}
                  <span className="flow__node">
                    {label}
                    <span>{sub}</span>
                  </span>
                </span>
              ))}
            </div>
          </div>
        </details>
      </div>
    </article>
  )
}

export default function Log() {
  return (
    <section className="section" id="work" tabIndex={-1}>
      <div className="wrap">
        <p className="logmark" data-reveal>
          <b>[log]</b> 02 · selected work
        </p>
        <h2 className="head" data-reveal>
          {log.heading}
        </h2>
        <p className="log__intro" data-reveal>
          {log.intro}
        </p>
        <div className="entries">
          {log.entries.map((e) => (
            <Entry e={e} key={e.label} />
          ))}
        </div>
        <aside className="casecard" data-reveal>
          <p className="casecard__kicker">{caseStudy.kicker}</p>
          <h3 className="casecard__title">{caseStudy.title}</h3>
          <p className="casecard__body">{caseStudy.summary}</p>
          <a className="alink" href={`case-study/${caseStudy.slug}/`}>
            read the case study
            <Arrow />
          </a>
        </aside>

        <p className="log__foot" data-reveal>
          {log.footnote}
        </p>
      </div>
    </section>
  )
}
