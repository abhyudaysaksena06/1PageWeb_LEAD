import { useEffect, useRef } from 'react'

/**
 * TransitionBridge — scroll-scrubbed morph between two adjacent sections.
 *
 * A 200vh section with a sticky full-viewport Canvas2D. ~620 particles morph
 * through a sequence of keyframe shapes (grid lines → orb → explosion →
 * reactor rings → smiley…) as the user scrolls through the bridge. There is
 * NO autonomous animation: every frame is a pure function of scroll progress,
 * so stopping mid-scroll freezes the morph exactly where it is.
 *
 * Variants:
 *  - "events-team":     red grid lines shatter into dots, converge into the
 *                       cyan wireframe orb (hands off to Team's real orb).
 *  - "team-sponsors":   orb descends, compresses, EXPLODES; debris swirls
 *                       into the arc-reactor's rings + struts silhouette.
 *  - "sponsors-gallery": reactor rings unravel and scatter; dots redraw as
 *                       the gallery's smiley (outline → eyes → smile arc).
 *
 * Background cross-fades between the neighbouring sections' colours so each
 * page appears to transform "sleekly" into the next.
 */

const N = 620 // particle count — identical in every shape so morphs are 1:1

/* Deterministic per-index pseudo-random (stable across frames/renders). */
function rnd(i, salt = 0) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}

const smoothstep = (t) => t * t * (3 - 2 * t)
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const lerp = (a, b, t) => a + (b - a) * t

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function mixColor(c1, c2, t) {
  const a = hexToRgb(c1)
  const b = hexToRgb(c2)
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(
    lerp(a[1], b[1], t)
  )},${Math.round(lerp(a[2], b[2], t))})`
}

/* ── Shape generators ─────────────────────────────────────────────────────
   Each returns { pts:[{x,y}], edges:[[i,j]], alphas?:[0..1] } with exactly
   N points. Edges are strokes drawn between CURRENT particle positions, so
   lines literally bend/dissolve while their endpoints travel. */

/** Full-viewport grid — Events' red grid wall. */
function gridShape(w, h) {
  const pts = []
  const edges = []
  const HL = 8 // horizontal lines
  const VL = 8
  const perH = 45
  const perV = Math.floor((N - HL * perH) / VL) // fill the rest
  for (let l = 0; l < HL; l++) {
    const y = (h * (l + 1)) / (HL + 1)
    const start = pts.length
    for (let k = 0; k < perH; k++) {
      pts.push({ x: (w * k) / (perH - 1), y })
      if (k > 0) edges.push([start + k - 1, start + k])
    }
  }
  for (let l = 0; l < VL; l++) {
    const x = (w * (l + 1)) / (VL + 1)
    const start = pts.length
    for (let k = 0; k < perV && pts.length < N; k++) {
      pts.push({ x, y: (h * k) / (perV - 1) })
      if (k > 0) edges.push([start + k - 1, start + k])
    }
  }
  while (pts.length < N) pts.push({ x: w / 2, y: h / 2 })
  return { pts, edges }
}

/** Grid points drifted apart — "lines convert into dots". */
function scatterShape(w, h) {
  const g = gridShape(w, h)
  const s = Math.min(w, h)
  const pts = g.pts.map((p, i) => ({
    x: p.x + (rnd(i, 1) - 0.5) * s * 0.28,
    y: p.y + (rnd(i, 2) - 0.5) * s * 0.28,
  }))
  return { pts, edges: [] }
}

/** Unit fibonacci sphere, cached once (3D, rotated per-draw). */
const unitSphere = (() => {
  const pts = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N
    const r = Math.sqrt(1 - y * y)
    const th = golden * i
    pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r })
  }
  return pts
})()

/** Orb — projected sphere; cy01/scale01 position it; rot from scroll only. */
function orbShape(w, h, { cy01 = 0.5, scale01 = 0.3, rot = 0 } = {}) {
  const s = Math.min(w, h) * scale01
  const cx = w / 2
  const cy = h * cy01
  const pts = []
  const alphas = []
  for (let i = 0; i < N; i++) {
    const u = unitSphere[i]
    const x = u.x * Math.cos(rot) + u.z * Math.sin(rot)
    const z = -u.x * Math.sin(rot) + u.z * Math.cos(rot)
    pts.push({ x: cx + x * s, y: cy + u.y * s })
    alphas.push(0.35 + 0.65 * (z * 0.5 + 0.5)) // front hemisphere brighter
  }
  return { pts, edges: [], alphas }
}

/** Orb blown outward from its centre — per-particle radial factors. */
function explodedShape(w, h, { cy01 = 0.5, scale01 = 0.3, rot = 0 } = {}) {
  const base = orbShape(w, h, { cy01, scale01, rot })
  const cx = w / 2
  const cy = h * cy01
  const pts = base.pts.map((p, i) => {
    const f = 1.7 + rnd(i, 3) * 1.9
    return { x: cx + (p.x - cx) * f, y: cy + (p.y - cy) * f }
  })
  return { pts, edges: [], alphas: base.alphas.map((a) => a * 0.8) }
}

/** Arc-reactor silhouette — concentric rings + radial struts + core. */
function reactorShape(w, h) {
  const s = Math.min(w, h) * 0.3
  const cx = w / 2
  const cy = h / 2
  const pts = []
  const edges = []
  const rings = [
    { r: 0.34, count: 84 },
    { r: 0.58, count: 118 },
    { r: 0.82, count: 148 },
    { r: 1.0, count: 150 },
  ]
  rings.forEach(({ r, count }) => {
    const start = pts.length
    for (let k = 0; k < count; k++) {
      const a = (Math.PI * 2 * k) / count
      pts.push({ x: cx + Math.cos(a) * r * s, y: cy + Math.sin(a) * r * s })
      edges.push([start + k, start + ((k + 1) % count)])
    }
  })
  const struts = 10
  const perStrut = 10
  for (let l = 0; l < struts; l++) {
    const a = (Math.PI * 2 * l) / struts
    const start = pts.length
    for (let k = 0; k < perStrut; k++) {
      const r = lerp(0.34, 1.0, k / (perStrut - 1)) * s
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r })
      if (k > 0) edges.push([start + k - 1, start + k])
    }
  }
  // remaining points: tight core cluster (the glowing centre)
  while (pts.length < N) {
    const i = pts.length
    const a = rnd(i, 4) * Math.PI * 2
    const r = Math.sqrt(rnd(i, 5)) * 0.16 * s
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r })
  }
  return { pts, edges }
}

/** Gallery smiley — face outline, two eyes, smile arc. */
function smileyShape(w, h) {
  const s = Math.min(w, h) * 0.3
  const cx = w / 2
  const cy = h / 2
  const pts = []
  const edges = []
  const outline = 320
  let start = pts.length
  for (let k = 0; k < outline; k++) {
    const a = (Math.PI * 2 * k) / outline
    pts.push({ x: cx + Math.cos(a) * s, y: cy + Math.sin(a) * s })
    edges.push([start + k, start + ((k + 1) % outline)])
  }
  // eyes — small filled spiral clusters (canvas y grows downward)
  const eyePer = 60
  ;[-1, 1].forEach((side, e) => {
    for (let k = 0; k < eyePer; k++) {
      const i = pts.length
      const a = rnd(i, 6 + e) * Math.PI * 2
      const r = Math.sqrt(k / eyePer) * 0.11 * s
      pts.push({
        x: cx + side * 0.36 * s + Math.cos(a) * r,
        y: cy - 0.32 * s + Math.sin(a) * r,
      })
    }
  })
  // smile — downward arc (y-down canvas: angles 25°..155°)
  const mouth = N - pts.length
  start = pts.length
  for (let k = 0; k < mouth; k++) {
    const a = lerp(Math.PI * 0.14, Math.PI * 0.86, k / (mouth - 1))
    pts.push({ x: cx + Math.cos(a) * 0.58 * s, y: cy + Math.sin(a) * 0.58 * s })
    if (k > 0) edges.push([start + k - 1, start + k])
  }
  return { pts, edges }
}

/* ── Variant timelines ────────────────────────────────────────────────────
   Keyframes: shape builder + progress position + dot colour + stroke alpha.
   rot/cy are functions of overall progress p so every motion is scroll-fed. */

const VARIANTS = {
  'events-team': {
    bg: ['#ffffff', '#05030d'],
    frames: [
      { at: 0.0, make: (w, h) => gridShape(w, h), color: '#8f1d1d', stroke: 0.55 },
      { at: 0.45, make: (w, h) => scatterShape(w, h), color: '#b8443f', stroke: 0 },
      {
        at: 1.0,
        make: (w, h, p) => orbShape(w, h, { cy01: 0.55, scale01: 0.3, rot: p * 2.4 }),
        color: '#3fe3ff',
        stroke: 0,
      },
    ],
  },
  'team-sponsors': {
    bg: ['#05030d', '#010308'],
    frames: [
      {
        at: 0.0,
        make: (w, h, p) => orbShape(w, h, { cy01: 0.3, scale01: 0.3, rot: p * 2.0 }),
        color: '#3fe3ff',
        stroke: 0,
      },
      {
        // orb has descended to the lower third and compressed — pre-detonation
        at: 0.38,
        make: (w, h, p) => orbShape(w, h, { cy01: 0.62, scale01: 0.16, rot: p * 3.2 }),
        color: '#7ce5e6',
        stroke: 0,
      },
      {
        // detonation — debris field
        at: 0.62,
        make: (w, h, p) => explodedShape(w, h, { cy01: 0.58, scale01: 0.2, rot: p * 3.2 }),
        color: '#9bd8ff',
        stroke: 0,
      },
      { at: 1.0, make: (w, h) => reactorShape(w, h), color: '#00d2ff', stroke: 0.5 },
    ],
  },
  'sponsors-gallery': {
    bg: ['#010308', '#0e0e0e'],
    frames: [
      { at: 0.0, make: (w, h) => reactorShape(w, h), color: '#00d2ff', stroke: 0.5 },
      {
        at: 0.42,
        make: (w, h) => explodedShape(w, h, { cy01: 0.5, scale01: 0.26 }),
        color: '#8fd8e8',
        stroke: 0,
      },
      { at: 1.0, make: (w, h) => smileyShape(w, h), color: '#f5f3ee', stroke: 0.7 },
    ],
  },
}

export default function TransitionBridge({ variant }) {
  const sectionRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    const canvas = canvasRef.current
    if (!section || !canvas) return
    const spec = VARIANTS[variant]
    if (!spec) return

    const ctx = canvas.getContext('2d')
    let w = 0
    let h = 0
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      draw()
    }

    const progress = () => {
      const rect = section.getBoundingClientRect()
      const range = rect.height - window.innerHeight
      return range > 0 ? clamp01(-rect.top / range) : 0
    }

    const isOnScreen = () => {
      const rect = section.getBoundingClientRect()
      return rect.bottom >= -50 && rect.top <= window.innerHeight + 50
    }

    const draw = (p) => {
      if (!isOnScreen()) return

      // locate keyframe segment
      const frames = spec.frames
      let k = 0
      while (k < frames.length - 2 && p > frames[k + 1].at) k++
      const A = frames[k]
      const B = frames[k + 1]
      const t = smoothstep(clamp01((p - A.at) / (B.at - A.at)))

      const sa = A.make(w, h, p)
      const sb = B.make(w, h, p)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = mixColor(spec.bg[0], spec.bg[1], p)
      ctx.fillRect(0, 0, w, h)

      // current particle positions + alphas
      const cur = new Array(N)
      for (let i = 0; i < N; i++) {
        cur[i] = {
          x: lerp(sa.pts[i].x, sb.pts[i].x, t),
          y: lerp(sa.pts[i].y, sb.pts[i].y, t),
          a: lerp(sa.alphas ? sa.alphas[i] : 1, sb.alphas ? sb.alphas[i] : 1, t),
        }
      }

      const color = mixColor(A.color, B.color, t)

      // strokes: outgoing shape's edges fade out, incoming shape's fade in —
      // drawn between CURRENT positions so lines bend as they travel
      ctx.lineWidth = 1
      ctx.strokeStyle = color
      const drawEdges = (edges, alpha) => {
        if (!edges.length || alpha <= 0.01) return
        ctx.globalAlpha = alpha
        ctx.beginPath()
        for (const [i, j] of edges) {
          ctx.moveTo(cur[i].x, cur[i].y)
          ctx.lineTo(cur[j].x, cur[j].y)
        }
        ctx.stroke()
      }
      drawEdges(sa.edges, (1 - t) * A.stroke)
      drawEdges(sb.edges, t * B.stroke)

      // dots
      ctx.fillStyle = color
      for (let i = 0; i < N; i++) {
        ctx.globalAlpha = 0.9 * cur[i].a
        ctx.fillRect(cur[i].x - 1.1, cur[i].y - 1.1, 2.2, 2.2)
      }
      ctx.globalAlpha = 1
    }

    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        draw()
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', resize)
    resize()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', resize)
    }
  }, [variant])

  return (
    <section
      ref={sectionRef}
      className="site-section"
      aria-hidden="true"
      style={{ height: '200vh', position: 'relative' }}
    >
      <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden' }}>
        <canvas ref={canvasRef} style={{ display: 'block' }} />
      </div>
    </section>
  )
}
