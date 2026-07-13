import './Home.css'

/**
 * Home — the "Overview" segment.
 * Placeholder hero until the real landing page is built. Kept fully
 * self-contained (its own scoped CSS) so it can be swapped out later.
 */
export default function Home() {
  return (
    <section id="home" className="site-section home-hero">
      <div className="home-hero__glow" aria-hidden="true" />
      <div className="home-hero__inner">
        <p className="home-hero__eyebrow">LEARN · EMERGE · ASPIRE · DISCOVER</p>
        <h1 className="home-hero__title">LEAD</h1>
        <p className="home-hero__sub">
          The official society experience — Initiatives, Leadership, Network,
          Archive &amp; more, all on one page.
        </p>
        <span className="home-hero__badge">Home / Overview — placeholder</span>
      </div>
      <div className="home-hero__scroll" aria-hidden="true">
        <span>SCROLL</span>
        <span className="home-hero__scroll-arrow">↓</span>
      </div>
    </section>
  )
}
