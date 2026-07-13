import Navbar from './components/Navbar/Navbar'
import TransitionBridge from './components/TransitionBridge/TransitionBridge'
import Home from './sections/Home/Home'
import Events from './sections/Events/Events'
import TeamSection from './sections/Team/index'
import Sponsors from './sections/Sponsors/Sponsors'
import Gallery from './sections/Gallery/Gallery'
import Contact from './sections/Contact/Contact'

/**
 * One-page site. Sections render in the required order:
 * 1 Home (Overview) · 2 Events (Initiatives) · 3 Team (Leadership)
 * 4 Sponsors (Network) · 5 Gallery (Archive) · 6 Contact (Let's Connect)
 *
 * TransitionBridge sections between pages morph one page's signature form
 * into the next (grid lines → orb → explosion → reactor → smiley), scrubbed
 * purely by scroll. Contact intentionally has no bridge — it arrives as a
 * normal page.
 */
export default function App() {
  return (
    <div className="site-root">
      <Navbar />
      <Home />
      <Events />
      <TransitionBridge variant="events-team" />
      <TeamSection />
      <TransitionBridge variant="team-sponsors" />
      <Sponsors />
      <TransitionBridge variant="sponsors-gallery" />
      <Gallery />
      <section id="contact" className="site-section">
        <Contact />
      </section>
    </div>
  )
}
