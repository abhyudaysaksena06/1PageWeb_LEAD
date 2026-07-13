import { useEffect, useRef, useState } from 'react'

/**
 * Mounts heavy (WebGL / rAF) section content only while the section is near
 * the viewport, so the whole one-page site never runs every 3D scene at once.
 *
 * Returns [ref, inView]. Attach ref to the section wrapper; render the heavy
 * children only when inView is true. `rootMargin` (px) pre-mounts just before
 * the section scrolls in so there is no visible pop-in.
 *
 * Implemented with a scroll/resize + rAF visibility check rather than
 * IntersectionObserver: IO callbacks are throttled to a near-halt when the
 * tab is backgrounded, which could leave a section unmounted; a manual
 * getBoundingClientRect check is immune to that and behaves identically.
 */
export function useInView({ rootMargin = 600, once = false } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const margin =
      typeof rootMargin === 'number' ? rootMargin : parseInt(rootMargin, 10) || 0

    let ticking = false
    let finished = false

    const compute = () => {
      ticking = false
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const visible = r.top < vh + margin && r.bottom > -margin
      setInView((prev) => {
        if (visible && !prev) {
          if (once) finished = true
          return true
        }
        if (!visible && !once && prev) return false
        return prev
      })
      if (finished) teardown()
    }

    const onScrollOrResize = () => {
      if (ticking || finished) return
      ticking = true
      requestAnimationFrame(compute)
    }

    function teardown() {
      window.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('resize', onScrollOrResize)
    }

    window.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('resize', onScrollOrResize, { passive: true })
    compute()

    return teardown
  }, [rootMargin, once])

  return [ref, inView]
}
