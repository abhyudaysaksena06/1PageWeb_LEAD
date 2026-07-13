import { useRef, useEffect } from 'react'

/**
 * useOrbState — drives the orb's SIZE / EMERGENCE purely from how far the
 * Team section has scrolled into the viewport. Nothing here animates on its
 * own: if the user stops scrolling, the target stays put (the only ambient
 * motion is the gentle idle spin/pulse inside OrbCanvas's render loop).
 *
 * Emergence model (scroll-only):
 *   entry = 0  → Team section still a full viewport below the top edge
 *                → orb is tiny + transparent ("not yet originated")
 *   entry = 1  → Team section top has reached the top of the viewport
 *                → orb fully formed
 * While scrolling deeper through the (tall) Team section the orb simply
 * holds at full — it never auto-shrinks.
 */

// Fully-formed orb (entry = 1)
const FULL = {
  scale: 1.0,
  wire1Opacity: 0.55,
  wire2Opacity: 0.25,
  particleOpacity: 0.85,
  glowScale: 7.5,
  cameraZ: 9.0,
  groupY: -1.0,
}

// Just-born orb (entry = 0): small, dim, tight glow
const SEED = {
  scale: 0.12,
  wire1Opacity: 0.0,
  wire2Opacity: 0.0,
  particleOpacity: 0.0,
  glowScale: 1.6,
  cameraZ: 9.0,
  groupY: -1.0,
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val))
}

function smooth(t) {
  return t * t * (3 - 2 * t)
}

function lerpState(from, to, t) {
  const out = {}
  for (const key of Object.keys(from)) {
    out[key] = from[key] + (to[key] - from[key]) * t
  }
  return out
}

/** Emergence 0..1 from the Team section's position in the viewport. */
export function computeEntry(rect, vh) {
  // 0 when the section top sits one viewport below the top of the screen,
  // 1 by the time the section top reaches the top of the screen.
  return smooth(clamp((vh - rect.top) / vh, 0, 1))
}

export function useOrbState() {
  const orbStateRef = useRef({ ...SEED })

  useEffect(() => {
    const team = document.getElementById('team')
    let ticking = false

    const compute = () => {
      ticking = false
      if (!team) return
      const rect = team.getBoundingClientRect()
      const entry = computeEntry(rect, window.innerHeight)
      orbStateRef.current = lerpState(SEED, FULL, entry)
    }

    // Coalesce to one computation per frame — scroll is the ONLY driver.
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(compute)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    compute()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return orbStateRef
}

export function useExecSignal() {
  return useRef({ hoverIndex: -1, activeIndex: -1 })
}
