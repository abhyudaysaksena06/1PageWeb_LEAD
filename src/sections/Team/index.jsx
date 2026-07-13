import React, { useRef } from 'react';
import TeamHero from './TeamHero';
import ExecutiveSection from './ExecutiveSection';
import OrbCanvas from './OrbCanvas/OrbCanvas';
import { useOrbState, useExecSignal } from './hooks/useOrbState';
import { useInView } from '../../components/useInView';

export default function TeamSection() {
  const orbStateRef = useOrbState();
  const execSignalRef = useExecSignal();
  // Mount just as the section reaches the viewport so the orb originates and
  // animates on arrival — not pre-warmed 600px early.
  const [ref, inView] = useInView({ rootMargin: '150px 0px' });

  return (
    <section id="team" className="team-section-wrapper site-section" ref={ref} style={{ minHeight: '100vh' }}>
      {inView && (
        <>
          {/* OrbCanvas acts as the 3D background. */}
          <OrbCanvas orbStateRef={orbStateRef} execSignalRef={execSignalRef} />
          <TeamHero />
          <ExecutiveSection execSignalRef={execSignalRef} />
        </>
      )}
    </section>
  );
}
