import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { writing, caseStudy } from '../src/data/content.js'

/* Social cards for the standalone pages: 1200x630, the dark sheet, a teal
   rule, Literata for the type. Generated with ImageMagick from the
   repository's own font copies (public/assets/fonts, SIL OFL 1.1), so the
   cards are reproducible instead of mystery binaries.

   Run with `npm run og` after adding or renaming a note. */

const OUT = 'public/assets/og'
const FONTS = 'public/assets/fonts'
const PAPER = '#101a1f'
const INK = '#e9eff1'
const MUTED = '#9fb1b9'
const ACCENT = '#56b8c2'
const GO = '#74c79a'
const WORK = mkdtempSync(join(tmpdir(), 'og-'))

const convert = (args) => execFileSync(process.env.MAGICK || 'convert', args, { stdio: 'pipe' })

mkdirSync(OUT, { recursive: true })

/* the brand accent, rebuilt from the same stop the CSS uses */
convert(['-size', '1040x6', 'gradient:#56b8c2-#56b8c2', join(WORK, 'rule.png')])

const card = ({ slug, kicker, title, line }) => {
  const out = join(OUT, `${slug}.png`)
  const type = join(WORK, `${slug}-title.png`)
  /* the blurb runs on one line: keep it inside the 1200px canvas */
  const blurb = line.length > 82 ? `${line.slice(0, 79).trimEnd()}…` : line

  /* the title wraps inside a 1040px column */
  convert([
    '-background', 'none',
    '-fill', INK,
    '-font', join(FONTS, 'literata-latin-500-normal.woff2'),
    '-pointsize', '64',
    '-size', '1040x280',
    `caption:${title}`,
    type,
  ])

  convert([
    '-size', '1200x630', `xc:${PAPER}`,
    join(WORK, 'rule.png'), '-geometry', '+80+0', '-composite',
    '-font', join(FONTS, 'literata-latin-600-normal.woff2'),
    '-pointsize', '24',
    '-fill', ACCENT,
    '-annotate', '+80+132', kicker,
    type, '-geometry', '+80+180', '-composite',
    '-font', join(FONTS, 'literata-latin-400-normal.woff2'),
    '-pointsize', '24',
    '-fill', MUTED,
    '-annotate', '+80+560', blurb,
    '-gravity', 'NorthEast',
    '-font', join(FONTS, 'literata-latin-500-normal.woff2'),
    '-pointsize', '22',
    '-fill', GO,
    '-annotate', '+80+52', 'fellow3-1.github.io',
    '-depth', '8',
    '-strip',
    out,
  ])

  console.log(`og card: ${out}`)
}

try {
  for (const post of writing.posts) {
    card({
      slug: post.slug,
      kicker: `Felloh 3.1 · ${post.tag}`,
      title: post.title,
      line: post.blurb,
    })
  }
  card({
    slug: caseStudy.slug,
    kicker: 'Felloh 3.1 · case study',
    title: caseStudy.title,
    line: 'The rule behind the site, what it cut, and how it is checked.',
  })
} finally {
  rmSync(WORK, { recursive: true, force: true })
}