import { useEffect, useState } from 'react'
import './Navbar.css'

// Center tabs — Home and Contact are intentionally excluded (logo -> top,
// "Let's Connect" -> contact live on the sides).
const TABS = [
  { id: 'events', label: 'Initiatives' },
  { id: 'team', label: 'Leadership' },
  { id: 'sponsors', label: 'Network' },
  { id: 'gallery', label: 'Archive' },
]

function scrollToId(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function Navbar() {
  const [active, setActive] = useState('home')

  // Scroll-spy: highlight the tab for whichever section owns the viewport.
  useEffect(() => {
    const ids = ['home', ...TABS.map((t) => t.id), 'contact']
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  return (
    <nav className="lead-nav" aria-label="Primary">
      <div className="lead-nav__capsule">
        <button
          className="lead-nav__brand"
          onClick={() => scrollToId('home')}
          aria-label="LEAD — back to top"
        >
          <span className="lead-nav__brand-mark" aria-hidden="true">✛</span>
          <span className="lead-nav__brand-word">LEAD</span>
        </button>

        <ul className="lead-nav__tabs">
          {TABS.map((tab) => (
            <li key={tab.id}>
              <button
                className={
                  'lead-nav__tab' + (active === tab.id ? ' is-active' : '')
                }
                onClick={() => scrollToId(tab.id)}
              >
                {tab.label}
              </button>
            </li>
          ))}
        </ul>

        <button
          className={
            'lead-nav__cta' + (active === 'contact' ? ' is-active' : '')
          }
          onClick={() => scrollToId('contact')}
        >
          Let&apos;s Connect
        </button>
      </div>
    </nav>
  )
}
