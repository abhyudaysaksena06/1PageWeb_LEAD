import { useEffect } from 'react'

/**
 * useScrollPin — hard scroll-lock for a full-viewport section.
 *
 * When the section reaches the top of the viewport, the page is PINNED: wheel
 * / touch / keyboard scroll no longer moves the page, it only advances a
 * progress value 0→1 (written into `progressRef.current`). The page is only
 * released to scroll on to the next section once progress hits 1 (downward) —
 * or back to 0 (upward). This is what makes the reactor assemble in place
 * "on one scroll" instead of the section scrolling away while it animates.
 *
 * The section MUST be exactly one viewport tall (height: 100vh).
 *
 * @param {string} sectionId          id of the section element
 * @param {{current:number}} progressRef  ref that receives smoothed 0..1 progress
 * @param {object} [opts]
 */
export function useScrollPin(sectionId, progressRef, opts = {}) {
  const {
    wheelSensitivity = 0.0011, // wheel px → progress delta
    touchSensitivity = 0.0026, // touch px → progress delta
    keySensitivity = 0.12, // per arrow/space key press
    lerp = 8, // higher = snappier catch-up
  } = opts

  useEffect(() => {
    let mode = 'idle' // 'idle' | 'scrub'
    let target = progressRef.current || 0
    let current = target
    let raf = 0
    let last = performance.now()

    const el = () => document.getElementById(sectionId)
    const topAbs = () => {
      const e = el()
      return e ? e.getBoundingClientRect().top + window.scrollY : 0
    }
    const snapToTop = () => window.scrollTo(0, topAbs())
    const clamp01 = (v) => Math.min(1, Math.max(0, v))

    /**
     * Decide whether this scroll delta should be captured, and apply it.
     * Returns true if the event was consumed (caller should preventDefault).
     */
    const consume = (deltaPx, sensitivity) => {
      const e = el()
      if (!e) return false
      const rect = e.getBoundingClientRect()
      const down = deltaPx > 0

      if (mode === 'idle') {
        // Engage ONLY when the section's top edge is arriving at the top of the
        // viewport while scrolling down, and the assembly isn't already
        // complete. We intentionally do NOT re-lock on upward scroll from
        // sections further down (that would teleport the page back here); once
        // assembled, the section is "open" and scrolls through freely. Rewind
        // is still possible while actively pinned (handled in the scrub below).
        const vh = window.innerHeight
        const arrivingAtTop =
          rect.top <= Math.max(deltaPx, 0) + 1 && rect.top > -vh * 0.9
        const canGoDown = down && target < 0.999 && arrivingAtTop

        if (!canGoDown) return false // let the page scroll normally

        mode = 'scrub'
        snapToTop()
      }

      // mode === 'scrub'
      const next = clamp01(target + deltaPx * sensitivity)
      target = next
      snapToTop()

      // Release at the ends so the page can continue past the section.
      if (down && target >= 0.999) {
        target = 1
        mode = 'idle'
      } else if (!down && target <= 0.001) {
        target = 0
        mode = 'idle'
      }
      return true
    }

    const onWheel = (ev) => {
      if (consume(ev.deltaY, wheelSensitivity)) ev.preventDefault()
    }

    let touchY = 0
    const onTouchStart = (ev) => {
      touchY = ev.touches[0].clientY
    }
    const onTouchMove = (ev) => {
      const y = ev.touches[0].clientY
      const dy = touchY - y // finger up (scroll down) → positive
      touchY = y
      if (consume(dy, touchSensitivity)) ev.preventDefault()
    }

    const onKey = (ev) => {
      let dir = 0
      if (['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(ev.key)) dir = 1
      else if (['ArrowUp', 'PageUp'].includes(ev.key)) dir = -1
      if (dir === 0) return
      // Reuse consume with a synthetic px delta so engagement logic matches.
      if (consume(dir * keySensitivity / wheelSensitivity, wheelSensitivity)) {
        ev.preventDefault()
      }
    }

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      current += (target - current) * Math.min(1, dt * lerp)
      if (Math.abs(target - current) < 0.0004) current = target
      progressRef.current = current
      // Keep the page pinned while actively scrubbing.
      if (mode === 'scrub') snapToTop()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKey)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
    }
  }, [sectionId, progressRef, wheelSensitivity, touchSensitivity, keySensitivity, lerp])
}
