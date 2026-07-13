import { useEffect, useRef } from 'react';
import { COLORS } from '../lib/constants';
import { clamp, lerp, smoothstep } from '../lib/phases';

type Props = { progress: number };

const GRID = 150;
const SEGMENTS = 60;

// Hover wave — concentric ripples
const WAVE_INFLUENCE = 133;
const WAVE_AMP = 14;
const WAVE_FREQ = 0.05;
const WAVE_SPEED = 5;

// Hover pull (gentle)
const HOVER_INFLUENCE = 200;
const HOVER_STRENGTH = 12;

// Drag — web/mesh pull from grab point
const DRAG_RADIUS = 350;
const DRAG_RELEASE_SPEED = 0.12;
const DRAG_INNER = 40;
const DRAG_SHARPNESS = 5;

const MOUSE_LERP = 0.08;

export function InteractiveGrid({ progress }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rawMouseRef = useRef({ x: -9999, y: -9999 });
  const smoothMouseRef = useRef({ x: -9999, y: -9999 });
  // Grab point = where mousedown happened (anchor on the mesh)
  const grabRef = useRef({ x: 0, y: 0 });
  // Current pull offset = how far the mesh is being pulled from the grab point
  const pullRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const rafRef = useRef(0);
  const timeRef = useRef(0);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    if (!ctx) return;

    const onMove = (e: MouseEvent) => {
      rawMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      grabRef.current = { x: e.clientX, y: e.clientY };
      pullRef.current = { x: 0, y: 0 };
    };
    const onUp = () => {
      isDraggingRef.current = false;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);

    let prevW = 0;
    let prevH = 0;
    let dpr = 1;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      timeRef.current += dt;

      const w = window.innerWidth;
      const h = window.innerHeight;
      dpr = window.devicePixelRatio || 1;

      if (w !== prevW || h !== prevH) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        prevW = w;
        prevH = h;
      }

      // Smooth hover mouse
      const sm = smoothMouseRef.current;
      const rm = rawMouseRef.current;
      sm.x += (rm.x - sm.x) * MOUSE_LERP;
      sm.y += (rm.y - sm.y) * MOUSE_LERP;

      // Pull offset: difference between current cursor and grab point
      const pull = pullRef.current;
      if (isDraggingRef.current) {
        let targetX = rm.x - grabRef.current.x;
        let targetY = rm.y - grabRef.current.y;
        const maxPull = GRID * 1.08;
        const tMag = Math.sqrt(targetX * targetX + targetY * targetY);
        if (tMag > maxPull) {
          targetX = (targetX / tMag) * maxPull;
          targetY = (targetY / tMag) * maxPull;
        }
        pull.x += (targetX - pull.x) * 0.06;
        pull.y += (targetY - pull.y) * 0.06;
      } else {
        pull.x *= (1 - DRAG_RELEASE_SPEED);
        pull.y *= (1 - DRAG_RELEASE_SPEED);
      }
      const pullMag = Math.sqrt(pull.x * pull.x + pull.y * pull.y);

      const p = progressRef.current;
      const openReveal = smoothstep(0.04, 0.22, p);
      const closeReveal = 1 - smoothstep(0.80, 0.96, p);
      const reveal = p < 0.5 ? openReveal : closeReveal;
      const opacity = 1 - clamp((reveal - 0.86) / 0.14);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (opacity <= 0) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      ctx.globalAlpha = opacity;

      // Capsule clip
      const ASPECT = 0.42;
      const ph0 = h * 0.78;
      const pw0 = Math.max(ph0 * ASPECT, 1);
      const targetW = 1.25 * Math.max(w, h * 0.72);
      const scale = lerp(1, targetW / pw0, reveal);
      const cpw = Math.max(pw0 * scale, 0);
      const cph = Math.max(ph0 * scale, 0);
      const capX = (w - cpw) / 2;
      const capY = (h - cph) / 2;

      const PAD = 8;
      const cx2 = capX - PAD;
      const cy2 = capY - PAD;
      const pw2 = cpw + PAD * 2;
      const ph2 = cph + PAD * 2;
      const rx2 = Math.min(pw2, ph2) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.moveTo(cx2 + rx2, cy2);
      ctx.arcTo(cx2 + pw2, cy2, cx2 + pw2, cy2 + rx2, rx2);
      ctx.arcTo(cx2 + pw2, cy2 + ph2, cx2 + pw2 - rx2, cy2 + ph2, rx2);
      ctx.arcTo(cx2, cy2 + ph2, cx2, cy2 + ph2 - rx2, rx2);
      ctx.arcTo(cx2, cy2, cx2 + rx2, cy2, rx2);
      ctx.closePath();
      ctx.clip('evenodd');

      const mx = sm.x;
      const my = sm.y;
      const gx = grabRef.current.x;
      const gy = grabRef.current.y;
      const time = timeRef.current;

      const offsetX = w / 2 - Math.ceil(w / 2 / GRID) * GRID;
      const offsetY = h / 2 - Math.ceil(h / 2 / GRID) * GRID;

      const displace = (px: number, py: number): [number, number] => {
        let ox = 0;
        let oy = 0;

        // Hover: subtle wave ripple
        const hdx = px - mx;
        const hdy = py - my;
        const hDist = Math.sqrt(hdx * hdx + hdy * hdy);

        if (hDist < WAVE_INFLUENCE && hDist > 0.5) {
          const wt = 1 - hDist / WAVE_INFLUENCE;
          const smooth = wt * wt * (3 - 2 * wt);
          const wave = Math.sin(hDist * WAVE_FREQ - time * WAVE_SPEED) * WAVE_AMP * smooth;
          const nx = hdx / hDist;
          const ny = hdy / hDist;
          ox += nx * wave;
          oy += ny * wave;
          // Tangential curl for curvy feel
          const curl = Math.sin(hDist * WAVE_FREQ * 1.5 - time * WAVE_SPEED * 0.7) * WAVE_AMP * 0.4 * smooth;
          ox += -ny * curl;
          oy += nx * curl;
        }

        // Hover: gentle pull
        if (hDist < HOVER_INFLUENCE && hDist > 0.5) {
          const ht = 1 - hDist / HOVER_INFLUENCE;
          const ease = ht * ht * ht * (ht * (ht * 6 - 15) + 10);
          ox -= (hdx / hDist) * ease * HOVER_STRENGTH;
          oy -= (hdy / hDist) * ease * HOVER_STRENGTH;
        }

        // Drag: pinch pull — tight inner zone + softer secondary falloff
        if (pullMag > 0.5) {
          const ddx = px - gx;
          const ddy = py - gy;
          const dDist = Math.sqrt(ddx * ddx + ddy * ddy);
          if (dDist < DRAG_RADIUS) {
            let factor: number;
            if (dDist < DRAG_INNER) {
              // Inner pinch zone — nearly 1:1 with pull, very tight
              const it = 1 - dDist / DRAG_INNER;
              factor = 0.4 + 0.6 * it;
            } else {
              // Outer secondary zone — steep drop from inner edge
              const ot = 1 - (dDist - DRAG_INNER) / (DRAG_RADIUS - DRAG_INNER);
              factor = 0.4 * Math.pow(ot, DRAG_SHARPNESS);
            }
            ox += pull.x * factor;
            oy += pull.y * factor;
          }
        }

        return [px + ox, py + oy];
      };

      ctx.strokeStyle = COLORS.gridLine;
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const drawCurvedLine = (points: [number, number][]) => {
        if (points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length - 1; i++) {
          const cpx = (points[i][0] + points[i + 1][0]) / 2;
          const cpy = (points[i][1] + points[i + 1][1]) / 2;
          ctx.quadraticCurveTo(points[i][0], points[i][1], cpx, cpy);
        }
        const last = points[points.length - 1];
        ctx.lineTo(last[0], last[1]);
        ctx.stroke();
      };

      for (let x = offsetX; x <= w + GRID; x += GRID) {
        const pts: [number, number][] = [];
        for (let s = 0; s <= SEGMENTS; s++) {
          const py = -GRID + (s / SEGMENTS) * (h + 2 * GRID);
          pts.push(displace(x, py));
        }
        drawCurvedLine(pts);
      }

      for (let y = offsetY; y <= h + GRID; y += GRID) {
        const pts: [number, number][] = [];
        for (let s = 0; s <= SEGMENTS; s++) {
          const px = -GRID + (s / SEGMENTS) * (w + 2 * GRID);
          pts.push(displace(px, y));
        }
        drawCurvedLine(pts);
      }

      ctx.restore();
      ctx.globalAlpha = 1;
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 11,
        pointerEvents: 'none',
      }}
    />
  );
}
