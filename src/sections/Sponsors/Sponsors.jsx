import { useRef } from 'react'
import ArcReactor from './ArcReactor'
import { SPONSORS_DATA } from '../../data/sponsorsData'
import { useInView } from '../../components/useInView'
import { useScrollPin } from '../../components/useScrollPin'

/**
 * Sponsors — the "Network" segment.
 *
 * The section is one viewport tall and hard-pinned: when it reaches the top of
 * the screen the page locks, and scrolling only assembles the arc reactor
 * (progress 0→1). The page can't move on to the next section until the
 * assembly finishes — and scrolling back up rewinds it. See useScrollPin.
 */
export default function Sponsors() {
  const [ref, inView] = useInView({ rootMargin: '400px 0px' })
  const progressRef = useRef(0)

  // Drive the reactor assembly from pinned scroll.
  useScrollPin('sponsors', progressRef)

  return (
    <section
      id="sponsors"
      className="site-section"
      ref={ref}
      style={{ height: '100vh', overflow: 'hidden' }}
    >
      {inView && <ArcReactor sponsors={SPONSORS_DATA} introProgressRef={progressRef} />}
    </section>
  )
}
