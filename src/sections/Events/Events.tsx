import { Canvas } from '@react-three/fiber';
import { useCallback, useRef, useState } from 'react';
import { Experience } from './components/Experience';
import { InteractiveGrid } from './components/InteractiveGrid';
import { PillOpening } from './components/PillOpening';
import { Hud } from './components/Hud';
import { useScrollTimeline } from './hooks/useScrollTimeline';
// @ts-expect-error — JS hook, no types needed
import { useInView } from '../../components/useInView';
import './styles/app.css';

/**
 * Events — the "Initiatives" segment of the one-page site.
 * A full-viewport interactive stage. Wheel input only scrubs the reveal
 * while the cursor is over the capsule (see useScrollTimeline); otherwise
 * the page scrolls past it normally.
 */
export default function Events() {
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);

  const onProgress = useCallback((value: number) => {
    progressRef.current = value;
    setProgress(value);
  }, []);

  useScrollTimeline(onProgress);

  const [ref, inView] = useInView({ rootMargin: '600px 0px' });

  return (
    <section id="events" className="events site-section" ref={ref}>
      <div id="stage" className="stage">
        {inView && (
          <>
            <Canvas
              className="stage__canvas"
              camera={{ position: [0, 0, 10], fov: 40, near: 0.1, far: 100 }}
              dpr={[1, 2]}
              gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
            >
              <Experience progressRef={progressRef} />
            </Canvas>

            <InteractiveGrid progress={progress} />
            <PillOpening progress={progress} />
            <Hud progress={progress} />
          </>
        )}
      </div>
    </section>
  );
}
