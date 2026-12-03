import { useState } from 'react'
import { brand } from '../data/content.js'
import { useTheme } from '../theme.js'

/* The classic contribution snake. Two sources, in order of preference:
   1. the `output` branch, rebuilt twice a day by .github/workflows/snake.yml
      through Platane/snk (animated, always fresh);
   2. the snapshot committed at the repo root, which renders immediately and
      keeps rendering if Actions is ever paused.
   Only if both are unreachable does the section admit it and point at the
   real graph. */

/* light and dark variants, so the grid dresses to the page theme */
const SNAKE = {
  light: 'https://raw.githubusercontent.com/Fellow3-1/Fellow3-1/output/github-contribution-grid-snake.svg',
  dark: 'https://raw.githubusercontent.com/Fellow3-1/Fellow3-1/output/github-contribution-grid-snake-dark.svg',
}
const SNAPSHOT = {
  light: 'https://raw.githubusercontent.com/Fellow3-1/Fellow3-1/main/github-snake.svg',
  dark: 'https://raw.githubusercontent.com/Fellow3-1/Fellow3-1/main/github-snake-dark.svg',
}

export default function Contributions() {
  const [theme] = useTheme()
  const [errored, setErrored] = useState(false)
  const [snapFailed, setSnapFailed] = useState(false)

  /* a theme change resets the fallback ladder back to the fresh source.
     Adjusting state during render is the documented pattern for "reset when a
     prop changes" and avoids a second paint with the old theme's error state. */
  const [seenTheme, setSeenTheme] = useState(theme)
  if (seenTheme !== theme) {
    setSeenTheme(theme)
    setErrored(false)
    setSnapFailed(false)
  }

  const src = errored ? SNAPSHOT[theme] : SNAKE[theme]
  const failed = errored && snapFailed
  const step = () => {
    if (!errored) return setErrored(true)
    setSnapFailed(true)
  }

  return (
    <section className="section" id="contributions">
      <div className="wrap">
        <h2 className="head" data-reveal>
          The contribution snake
        </h2>
        <div className="snake" data-reveal>
          {failed ? (
            <p className="snake__note">
              The snake is between runs and no snapshot is reachable. The honest grid
              lives at{' '}
              <a className="alink" href={brand.repoUrl} target="_blank" rel="noreferrer">
                {brand.repo}
              </a>
              .
            </p>
          ) : (
            <img
              src={src}
              alt={`GitHub contribution snake for ${brand.handle}: the grid, animated as a snake eating commits`}
              width="880"
              height="192"
              loading="lazy"
              decoding="async"
              onError={step}
            />
          )}
        </div>
      </div>
    </section>
  )
}