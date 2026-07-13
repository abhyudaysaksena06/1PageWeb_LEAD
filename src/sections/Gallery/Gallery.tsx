import TunnelSection from './components/TunnelSection'
// @ts-expect-error — JS hook, no types needed
import { useInView } from '../../components/useInView'
import './styles/global.css'

/** Gallery — the "Archive" segment. Canvas tunnel mounts only in view. */
export default function Gallery() {
  const [ref, inView] = useInView({ rootMargin: '600px 0px' })
  return (
    <section id="gallery" className="site-section" ref={ref} style={{ minHeight: '100vh' }}>
      {inView && <TunnelSection />}
    </section>
  )
}
