import { useEffect, useRef } from 'react'
import { getTheme } from '../theme.js'

/* The swarm: four capability domains drifting in one shared field. A live
   canvas that reacts to the pointer, scrolls with the page and pins to a
   single domain on click.

   Why hand-written: this is the one place the page needs true simulation and
   true per-frame painting, and a canvas keeps the bundle at zero added
   dependencies. Everything else on the site is static HTML and CSS.

   Performance contract:
   · one rAF loop, stopped when the canvas scrolls out of view, the tab hides,
     or the visitor prefers reduced motion (which gets a static paint instead);
   · no React state updates during the animation — the phase readout and the
     meter are written straight to the DOM through refs;
   · device pixel ratio is clamped so a 3× display cannot quadruple the fill
     cost;
   · pointer and scroll inputs are cheap and throttled — the loop only reads
     them once per frame. */

/* The four domain colours, one per capability group. They carry the same
   hues as the chips and the row dots in the stylesheet, so the canvas, the
   chips and the list below read as a single system. */
const PALETTES = {
  light: {
    grid: 'rgba(31, 48, 56, 0.07)',
    clusters: [
      { hex: '#0d7480', rgb: '13, 116, 128' }, // sys · teal
      { hex: '#2e6e4e', rgb: '46, 110, 78' },  // net · moss
      { hex: '#46617d', rgb: '70, 97, 125' },  // cloud · steel
      { hex: '#8a6a34', rgb: '138, 106, 52' }, // data · bronze
    ],
    edgeRgb: '13, 116, 128',
    edgeAlpha: [0.07, 0.14, 0.24],
    trunkRgb: '92, 107, 115',
    trunkAlpha: 0.18,
    labelMuted: 'rgba(92, 107, 115, 0.85)',
    labelActive: '#1f3038',
    ringAlpha: 0.22,
  },
  dark: {
    grid: 'rgba(233, 239, 241, 0.06)',
    clusters: [
      { hex: '#56b8c2', rgb: '86, 184, 194' }, // sys · teal light
      { hex: '#74c79a', rgb: '116, 199, 154' }, // net · moss light
      { hex: '#8fb3d9', rgb: '143, 179, 217' }, // cloud · steel light
      { hex: '#c9a35e', rgb: '201, 163, 94' },  // data · bronze light
    ],
    edgeRgb: '86, 184, 194',
    edgeAlpha: [0.09, 0.18, 0.32],
    trunkRgb: '159, 177, 185',
    trunkAlpha: 0.22,
    labelMuted: 'rgba(159, 177, 185, 0.85)',
    labelActive: '#e9eff1',
    ringAlpha: 0.3,
  },
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export default function SwarmField({ sectionRef, groups, activeIndex, pinnedIndex, onHover, onSelect }) {
  const canvasRef = useRef(null)
  const meterRef = useRef(null)
  const phaseRef = useRef(null)
  /* the newest props, readable from inside the long-lived rAF closure */
  const stateRef = useRef({ activeIndex, pinnedIndex })

  useEffect(() => {
    stateRef.current = { activeIndex, pinnedIndex }
  }, [activeIndex, pinnedIndex])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0
    let clock = 0
    /* how far into the section the visitor is: drives every scroll behaviour */
    let progress = 0
    let scrollVel = 0
    let lastScrollY = window.scrollY

    const pointer = { x: -1e4, y: -1e4, active: false }
    let agents = []
    let hubs = []
    const spatial = new Map()

    /* the four hub anchors, in relative plot coordinates */
    const HUB_SLOTS = [
      [0.26, 0.3],
      [0.72, 0.24],
      [0.34, 0.74],
      [0.78, 0.7],
    ]

    const seed = (groupIndex) => {
      const [hx, hy] = HUB_SLOTS[groupIndex % HUB_SLOTS.length]
      const a = Math.random() * Math.PI * 2
      const r = 14 + Math.random() * 46
      return {
        x: hx * width + Math.cos(a) * r,
        y: hy * height + Math.sin(a) * r,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        group: groupIndex,
        phase: Math.random() * Math.PI * 2,
        size: 1.1 + Math.random() * 1.5,
      }
    }

    const reseed = () => {
      agents = []
      const count = width < 560 ? 96 : width < 900 ? 150 : 210
      const perGroup = Math.floor(count / groups.length)
      for (let g = 0; g < groups.length; g += 1) {
        for (let i = 0; i < perGroup; i += 1) agents.push(seed(g))
      }
      hubs = groups.map((group, index) => {
        const [hx, hy] = HUB_SLOTS[index % HUB_SLOTS.length]
        return { code: group.code, x: hx * width, y: hy * height }
      })
    }

    const measure = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      reseed()
    }

    /* --- scroll measurement: progress through the section + signed velocity */
    const measureScroll = () => {
      const el = sectionRef?.current || canvas
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight || 1
      const total = rect.height + vh
      const seen = vh - rect.top
      progress = clamp(seen / total, 0, 1)
      const y = window.scrollY
      const delta = y - lastScrollY
      lastScrollY = y
      /* one signed pulse per scroll event, decayed by the loop */
      if (Math.abs(delta) > 0.5) scrollVel = clamp(delta / 42, -1, 1)
    }

    /* --- the field's four phases, derived from scroll position ------------ */
    const phaseName = (p, focus) => {
      if (focus >= 0) return `routing · ${groups[focus]?.code ?? ''}`.toLowerCase()
      if (p < 0.3) return 'flocking'
      if (p < 0.65) return 'weaving'
      return 'converging'
    }

    const isReduced = () => document.documentElement.classList.contains('reduce')

    /* --- forces -----------------------------------------------------------
       0 · wander          each agent carries its own slow noise
       1 · hub gravity     the agent's own domain anchor, tightened or eased
       2 · separation      never overlap: a hard personal space
       3 · alignment       match the heading of nearby flockmates
       4 · cohesion        drift toward the local centre of the flock
       5 · exit stream     when the section leaves, a calm laminar wake
       6 · scroll wave     scrolling drives real flock momentum
       7 · pointer vortex  a soft orbit around the cursor                       */
    const step = (dt) => {
      clock += dt
      const { activeIndex: focusLive, pinnedIndex: pinned } = stateRef.current
      const focus = pinned >= 0 ? pinned : focusLive

      /* scroll phases */
      const meshW = smoothstep(0.3, 0.65, progress)
      const flockW = smoothstep(0.15, 0.5, progress) * (1 - smoothstep(0.8, 1, progress) * 0.6)
      const streamW = smoothstep(0.78, 0.98, progress)
      const velBoost = Math.min(1, Math.abs(scrollVel) * 1.6)
      scrollVel *= 0.9

      const cell = 46
      spatial.clear()
      for (let i = 0; i < agents.length; i += 1) {
        const a = agents[i]
        const key = `${Math.floor(a.x / cell)},${Math.floor(a.y / cell)}`
        let bucket = spatial.get(key)
        if (!bucket) spatial.set(key, (bucket = []))
        bucket.push(i)
      }

      for (let i = 0; i < agents.length; i += 1) {
        const a = agents[i]
        let ax = 0
        let ay = 0

        /* 0 · wander */
        ax += Math.sin(clock * 0.7 + a.phase) * 0.28
        ay += Math.cos(clock * 0.55 + a.phase * 1.3) * 0.24

        /* 1 · hub gravity */
        const hub = hubs[a.group]
        if (hub) {
          const dx = hub.x - a.x
          const dy = hub.y - a.y
          const dist = Math.hypot(dx, dy) || 1
          const other = focus >= 0 && focus !== a.group
          /* the focused domain pulls its flock in; the others ease away */
          const pull = other ? -0.055 : focus === a.group ? 0.16 : 0.085
          ax += (dx / dist) * pull * (0.5 + meshW * 0.8)
          ay += (dy / dist) * pull * (0.5 + meshW * 0.8)
        }

        /* 2 · 3 · 4 · local flock rules against the 3×3 neighbourhood */
        const cx = Math.floor(a.x / cell)
        const cy = Math.floor(a.y / cell)
        let sepX = 0
        let sepY = 0
        let alignX = 0
        let alignY = 0
        let cohX = 0
        let cohY = 0
        let neighbours = 0
        for (let ox = -1; ox <= 1; ox += 1) {
          for (let oy = -1; oy <= 1; oy += 1) {
            const bucket = spatial.get(`${cx + ox},${cy + oy}`)
            if (!bucket) continue
            for (const j of bucket) {
              if (j === i) continue
              const b = agents[j]
              const dx = a.x - b.x
              const dy = a.y - b.y
              const d2 = dx * dx + dy * dy
              if (d2 > cell * cell) continue
              neighbours += 1
              if (d2 < 196 && d2 > 0.01) {
                /* separation: personal space inside 14px */
                const inv = 1 / Math.sqrt(d2)
                const force = (14 - 1 / inv) / 14
                sepX += dx * inv * force
                sepY += dy * inv * force
              }
              alignX += b.vx
              alignY += b.vy
              cohX += b.x
              cohY += b.y
            }
          }
        }
        if (neighbours > 0) {
          ax += sepX * (1.9 - meshW * 0.9)
          ay += sepY * (1.9 - meshW * 0.9)
          const alignPull = 0.05 + flockW * 0.085
          ax += (alignX / neighbours - a.vx) * alignPull
          ay += (alignY / neighbours - a.vy) * alignPull
          const cohPull = 0.012 + meshW * 0.05
          ax += (cohX / neighbours - a.x) * cohPull
          ay += (cohY / neighbours - a.y) * cohPull
        }

        /* 5 · exit stream: calm rightward/upward laminar wake past the section */
        if (streamW > 0.01) {
          const waveY = Math.sin(xi0(i) * 0.014 + clock * 1.4 + a.phase * 0.4) * 0.65
          ax += (2.1 - a.vx) * 0.045 * streamW
          ay += (waveY - 0.35 - a.vy) * 0.045 * streamW
        }

        /* 6 · scroll-velocity murmuration wave: scrolling drives real momentum */
        if (Math.abs(scrollVel) > 0.08) {
          const wave = Math.sin(a.x * 0.016 + a.phase * 0.5 + clock * 2.4)
          ax += scrollVel * 0.032 + wave * Math.abs(scrollVel) * 0.024
          ay += -scrollVel * 0.022 * Math.cos(a.y * 0.02 + a.phase)
        }

        /* 7 · pointer vortex: soft tangential orbit + gentle magnetic draw */
        if (pointer.active) {
          const dx = pointer.x - a.x
          const dy = pointer.y - a.y
          const d2 = dx * dx + dy * dy
          if (d2 < 145 * 145 && d2 > 9) {
            const dist = Math.sqrt(d2)
            const falloff = 1 - dist / 145
            const pull = dist > 42 ? 0.09 : -0.14
            ax += (dx / dist) * pull * falloff + (-dy / dist) * 0.16 * falloff
            ay += (dy / dist) * pull * falloff + (dx / dist) * 0.16 * falloff
          }
        }

        /* soft wall containment so the flock curves smoothly back inside the plot */
        const pad = 22
        if (a.x < pad && streamW < 0.5) ax += (pad - a.x) * 0.022
        else if (a.x > width - pad && streamW < 0.5) ax -= (a.x - (width - pad)) * 0.022
        if (a.y < pad) ay += (pad - a.y) * 0.022
        else if (a.y > height - pad) ay -= (a.y - (height - pad)) * 0.022

        const scale = dt * 60
        a.vx += ax * scale
        a.vy += ay * scale

        /* speed floor + ceiling keep motion fluid without jitter or stalling */
        const spd = Math.hypot(a.vx, a.vy) || 0.001
        const maxSpd = 2.25 + velBoost * 1.75 + (pointer.active ? 0.45 : 0)
        const minSpd = 0.42
        if (spd > maxSpd) {
          a.vx = (a.vx / spd) * maxSpd
          a.vy = (a.vy / spd) * maxSpd
        } else if (spd < minSpd) {
          a.vx = (a.vx / spd) * minSpd
          a.vy = (a.vy / spd) * minSpd
        }

        const nx = a.x + a.vx * scale
        const ny = a.y + a.vy * scale
        /* wrap horizontally in the exit stream so laminar flow stays continuous */
        if (streamW > 0.5) {
          a.x = nx > width + 8 ? -6 : nx < -10 ? width + 4 : nx
        } else {
          a.x = clamp(nx, 4, width - 4)
        }
        a.y = clamp(ny, 6, height - 6)
      }
    }

    /* a tiny helper kept out of the hot loop's reading path */
    const xi0 = (i) => agents[i]?.x || 0

    const drawGrid = (pal) => {
      ctx.strokeStyle = pal.grid
      ctx.lineWidth = 1
      ctx.beginPath()
      const gap = width < 560 ? 44 : 56
      for (let x = gap; x < width; x += gap) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
      }
      for (let y = gap; y < height; y += gap) {
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
      }
      ctx.stroke()
    }

    /* a faint backbone between the four hubs, woven in as the mesh phase rises */
    const drawBackbone = (pal, meshW, focus) => {
      if (meshW < 0.02 || hubs.length < 2) return
      ctx.strokeStyle = `rgba(${pal.trunkRgb}, ${(pal.trunkAlpha * meshW).toFixed(3)})`
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = 0; i < hubs.length; i += 1) {
        const a = hubs[i]
        const b = hubs[(i + 1) % hubs.length]
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
      }
      ctx.stroke()
      if (focus >= 0 && hubs[focus]) {
        ctx.strokeStyle = `rgba(${pal.clusters[focus].rgb}, ${(0.16 * meshW).toFixed(3)})`
        ctx.beginPath()
        for (let i = 0; i < hubs.length; i += 1) {
          if (i === focus) continue
          ctx.moveTo(hubs[focus].x, hubs[focus].y)
          ctx.lineTo(hubs[i].x, hubs[i].y)
        }
        ctx.stroke()
      }
    }

    const drawAgentsAndEdges = (pal, flockW, velBoost, focus) => {
      const meshStrength = smoothstep(0.3, 0.65, progress)
      /* spatial grid for the link pass */
      const cell = 52
      const grid = new Map()
      for (let i = 0; i < agents.length; i += 1) {
        const a = agents[i]
        const key = `${Math.floor(a.x / cell)},${Math.floor(a.y / cell)}`
        let bucket = grid.get(key)
        if (!bucket) grid.set(key, (bucket = []))
        bucket.push(i)
      }

      ctx.lineWidth = 1
      for (let i = 0; i < agents.length; i += 1) {
        const a = agents[i]
        const cx = Math.floor(a.x / cell)
        const cy = Math.floor(a.y / cell)
        /* draw a link only toward "greater" indices, once per pair */
        let links = 0
        for (let ox = -1; ox <= 1 && links < 3; ox += 1) {
          for (let oy = -1; oy <= 1 && links < 3; oy += 1) {
            const bucket = grid.get(`${cx + ox},${cy + oy}`)
            if (!bucket) continue
            for (const j of bucket) {
              if (j <= i || links >= 3) continue
              const b = agents[j]
              const dx = a.x - b.x
              const dy = a.y - b.y
              const d2 = dx * dx + dy * dy
              if (d2 > 62 * 62) continue
              const same = a.group === b.group
              const dim = focus >= 0 && !(same || a.group === focus || b.group === focus)
              const alpha = (dim ? 0.25 : 1) * (0.55 + meshStrength * 0.45)
              const dist = Math.sqrt(d2)
              const strength = 1 - dist / 62
              ctx.strokeStyle = same
                ? `rgba(${pal.clusters[a.group].rgb}, ${(0.16 * strength * alpha * (0.4 + flockW * 0.6)).toFixed(3)})`
                : `rgba(${pal.edgeRgb}, ${(pal.edgeAlpha[2] * strength * alpha * 0.6).toFixed(3)})`
              ctx.beginPath()
              ctx.moveTo(a.x, a.y)
              ctx.lineTo(b.x, b.y)
              ctx.stroke()
              links += 1
            }
          }
        }
      }

      /* the agents themselves: short comet strokes, brighter when moving */
      for (const a of agents) {
        const spd = Math.hypot(a.vx, a.vy)
        const col = pal.clusters[a.group]
        const dim = focus >= 0 && focus !== a.group ? 0.3 : 1
        const alpha = (0.5 + Math.min(0.4, spd * 0.16)) * dim
        const len = 4 + Math.min(9, spd * 2.6)
        const nx = a.vx / (spd || 1)
        const ny = a.vy / (spd || 1)
        ctx.strokeStyle = `rgba(${col.rgb}, ${alpha.toFixed(3)})`
        ctx.lineWidth = a.size
        ctx.beginPath()
        ctx.moveTo(a.x - nx * len, a.y - ny * len)
        ctx.lineTo(a.x, a.y)
        ctx.stroke()
        /* head dot */
        ctx.fillStyle = `rgba(${col.rgb}, ${(Math.min(1, alpha + 0.25)).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(a.x, a.y, a.size * 0.62, 0, Math.PI * 2)
        ctx.fill()
      }

      /* hub anchor rings + the domain code under each ring */
      const ringBase = width < 580 ? 22 : 30
      ctx.font = '600 11.5px Literata, Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      for (let h = 0; h < 4; h += 1) {
        const hub = hubs[h]
        const col = pal.clusters[h]
        const isFocus = focus === h
        const dim = focus >= 0 && !isFocus ? 0.38 : 1
        const pulse = isFocus ? Math.sin(clock * 2.1 + h * 1.4) * 2.4 : 0
        const r = ringBase * (0.72 + 0.28 * meshStrength) + (isFocus ? 7 : 0) + pulse * meshStrength

        ctx.strokeStyle = `rgba(${col.rgb}, ${(pal.ringAlpha * meshStrength * dim * (isFocus ? 1.85 : 1)).toFixed(3)})`
        ctx.lineWidth = isFocus ? 1.5 : 1
        ctx.beginPath()
        ctx.arc(hub.x, hub.y, r, 0, Math.PI * 2)
        ctx.stroke()

        /* inner core beacon */
        ctx.fillStyle = `rgba(${col.rgb}, ${(0.85 * meshStrength * dim).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(hub.x, hub.y, isFocus ? 4 : 3, 0, Math.PI * 2)
        ctx.fill()

        /* the code stamp under the ring */
        if (meshStrength > 0.35) {
          const labelAlpha = smoothstep(0.35, 0.7, meshStrength) * dim
          ctx.globalAlpha = labelAlpha
          ctx.fillStyle = isFocus ? pal.labelActive : pal.labelMuted
          ctx.fillText(hub.code, hub.x, hub.y + r + 12)
          ctx.globalAlpha = 1
        }
      }
      void velBoost
    }

    const paint = () => {
      const theme = getTheme()
      const pal = PALETTES[theme] || PALETTES.light
      const { activeIndex: focusLive, pinnedIndex: pinned } = stateRef.current
      const focus = pinned >= 0 ? pinned : focusLive
      ctx.clearRect(0, 0, width, height)
      drawGrid(pal)
      drawBackbone(pal, smoothstep(0.3, 0.65, progress), focus)
      drawAgentsAndEdges(pal, smoothstep(0.15, 0.5, progress), 0, focus)
    }

    /* reduced motion: a calm single frame, no loop */
    const drawStatic = () => {
      progress = 0.45
      paint()
      if (phaseRef.current) phaseRef.current.textContent = 'still frame'
      if (meterRef.current) meterRef.current.style.transform = 'scaleX(0.45)'
    }

    const stepAndPaint = (dt) => {
      step(dt)
      paint()
      /* update HUD directly — zero React re-renders on scroll */
      const { activeIndex: focusLive, pinnedIndex: pinned } = stateRef.current
      const focus = pinned >= 0 ? pinned : focusLive
      const label = phaseName(progress, focus)
      if (label !== phaseRef.current?.textContent && phaseRef.current) {
        phaseRef.current.textContent = label
      }
      if (meterRef.current) {
        meterRef.current.style.transform = `scaleX(${progress.toFixed(3)})`
      }
    }

    let prevTs = 0
    const loop = (ts) => {
      rafId = 0
      if (!inView || hidden || isReduced()) return
      const dt = prevTs ? clamp((ts - prevTs) / 1000, 0.004, 0.05) : 1 / 60
      prevTs = ts
      measureScroll()
      stepAndPaint(dt)
      rafId = window.requestAnimationFrame(loop)
    }

    const start = () => {
      stop()
      if (isReduced()) {
        drawStatic()
        return
      }
      prevTs = 0
      rafId = window.requestAnimationFrame(loop)
    }

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    /* --- inputs ------------------------------------------------------------ */
    const onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active = true
    }
    const onPointerLeave = () => {
      pointer.active = false
      pointer.x = -1e4
      pointer.y = -1e4
    }
    const onVisibility = () => {
      hidden = document.hidden
      if (!hidden && inView && !rafId) start()
      else if (hidden) stop()
    }
    const onThemeOrReduce = () => {
      if (isReduced()) {
        stop()
        drawStatic()
      } else if (inView && !hidden && !rafId) {
        start()
      }
    }

    let hidden = document.hidden
    let inView = true

    const mo = new MutationObserver(() => onThemeOrReduce())
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })

    const io = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              inView = entry.isIntersecting
              if (inView && !hidden && !rafId) start()
              else stop()
            }
          },
          { rootMargin: '80px 0px' }
        )
      : null
    if (io) io.observe(sectionRef?.current || canvas)

    measure()
    measureScroll()
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('f31:theme', onThemeOrReduce)
    const onResize = () => {
      measure()
      if (isReduced()) drawStatic()
    }
    window.addEventListener('resize', onResize)

    start()

    return () => {
      stop()
      mo.disconnect()
      io?.disconnect()
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('f31:theme', onThemeOrReduce)
      window.removeEventListener('resize', onResize)
    }
  }, [groups, sectionRef])

  /* redraw immediately if reduced motion is on and user clicks a domain chip */
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (document.documentElement.classList.contains('reduce')) {
      window.dispatchEvent(new CustomEvent('f31:theme', { detail: getTheme() }))
    }
  }, [activeIndex])

  return (
    <div className="swarm" data-reveal>
      <div className="swarm__viewport">
        <canvas className="swarm__canvas" ref={canvasRef} aria-hidden="true" />
        <div className="swarm__meter" aria-hidden="true">
          <span ref={meterRef} />
        </div>
      </div>
      <div className="swarm__hud">
        <span className="swarm__state" aria-hidden="true">
          <span ref={phaseRef}>flocking</span>
          <span className="swarm__hint">· scroll to converge, select a domain to route</span>
        </span>
        <div
          className="swarm__chips"
          role="group"
          aria-label="Highlight an infrastructure domain"
          onPointerLeave={() => onHover?.(-1)}
        >
          {groups.map((group, idx) => {
            const isPinned = pinnedIndex === idx
            const isHighlighted = activeIndex === idx
            return (
              <button
                key={group.code}
                type="button"
                className={`swarm__chip swarm__chip--${idx}${isHighlighted ? ' is-active' : ''}`}
                aria-pressed={isPinned}
                aria-label={`${isPinned ? 'Unpin' : 'Highlight'} ${group.title}`}
                onPointerMove={(event) => {
                  /* Hover focus follows real pointer movement only: pointerenter
                     also fires when scrolling slides a chip under a stationary
                     cursor, which made the field flicker while scrolling. */
                  if (event.pointerType !== 'touch') onHover?.(idx)
                }}
                onClick={() => onSelect(isPinned ? -1 : idx)}
              >
                <span className="swarm__chip-dot" aria-hidden="true" />
                {group.code}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}