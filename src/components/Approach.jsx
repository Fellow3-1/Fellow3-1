import { approach } from '../data/content.js'

/* The approach is printed as a slip: three habits in the order they happen,
   closed by the one line that says what the reader is left holding. */
export default function Approach() {
  return (
    <section className="section" id="approach">
      <div className="wrap">
        <h2 className="head" data-reveal>
          {approach.heading}
        </h2>
        <div className="blocks" data-reveal>
          {approach.blocks.map((b, i) => (
            <div className="block" key={b.title} data-reveal style={{ '--rd': `${i * 70}ms` }}>
              <h3>{b.title}</h3>
              <p>{b.body}</p>
            </div>
          ))}
          <p className="blocks__result">Every fix ends with a short written record.</p>
        </div>
      </div>
    </section>
  )
}