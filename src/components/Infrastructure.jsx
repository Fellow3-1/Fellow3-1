import { useState } from 'react'
import { infrastructure } from '../data/content.js'
import SwarmField from './SwarmField.jsx'

/* Four capability domains. The swarm above is the section's picture: a live
   field where each domain keeps its own colour, so the chips, the canvas and
   the rows below read as one system. Rows are set on the page with space and
   a tone step when active — no boxes. */
export default function Infrastructure() {
  const [pinned, setPinned] = useState(-1)
  const [hovered, setHovered] = useState(-1)

  const activeIndex = hovered >= 0 ? hovered : pinned

  return (
    <section className="section" id="infrastructure">
      <div className="wrap">
        <h2 className="head" data-reveal>{infrastructure.heading}</h2>
        <p className="infra__intro" data-reveal style={{ '--rd': '80ms' }}>{infrastructure.intro}</p>

        <SwarmField
          groups={infrastructure.groups}
          activeIndex={activeIndex}
          pinnedIndex={pinned}
          onHover={setHovered}
          onSelect={setPinned}
        />

        <div
          className={`infra__grid${activeIndex >= 0 ? ' has-focus' : ''}`}
          onPointerLeave={() => setHovered(-1)}
        >
          {infrastructure.groups.map((group, index) => {
            const isFocused = activeIndex === index
            return (
              <article
                className={`infra__card infra__card--${index}${isFocused ? ' is-active' : ''}`}
                key={group.title}
                data-reveal
                style={{ '--rd': `${index * 65}ms` }}
                onPointerMove={(event) => {
                  /* Hover focus follows real pointer movement only: pointerenter
                     also fires when scrolling slides a card under a stationary
                     cursor, which dimmed and rerouted the grid while scrolling. */
                  if (event.pointerType !== 'touch') setHovered(index)
                }}
                onClick={() => {
                  if (window.getSelection?.()?.toString()) return
                  setPinned((cur) => (cur === index ? -1 : index))
                }}
              >
                <div className="infra__card-top">
                  <span className="infra__code" aria-hidden="true">
                    <span className="infra__dot" />
                    {group.code}
                  </span>
                  {/* the row itself is click-only; this is the keyboard route to
                      the same pin toggle, and it carries the real label */}
                  <button
                    type="button"
                    className="infra__pin"
                    aria-pressed={pinned === index}
                    aria-label={`${pinned === index ? 'Unpin' : 'Pin'} ${group.title}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      setPinned((cur) => (cur === index ? -1 : index))
                    }}
                  >
                    <span className="infra__dot" aria-hidden="true" />
                  </button>
                </div>
                <h3>{group.title}</h3>
                <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </article>
            )
          })}
        </div>
        <p className="infra__note" data-reveal>{infrastructure.note}</p>
      </div>
    </section>
  )
}