import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

export interface Perspective3DCardProps {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
  glowTone?: 'lime' | 'emerald' | 'none';
}

const INTERACTIVE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function canEnableTilt(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return (
    window.matchMedia(INTERACTIVE_POINTER_QUERY).matches &&
    !window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
}

function buildGlowBackground(tone: 'lime' | 'emerald', xPct: number, yPct: number): string {
  const x = xPct.toFixed(1);
  const y = yPct.toFixed(1);
  if (tone === 'lime') {
    return `radial-gradient(420px circle at ${x}% ${y}%, rgba(163, 230, 53, 0.2), rgba(163, 230, 53, 0.06) 42%, transparent 72%)`;
  }
  return `radial-gradient(420px circle at ${x}% ${y}%, rgba(16, 185, 129, 0.14), rgba(11, 59, 36, 0.05) 45%, transparent 72%)`;
}

export function Perspective3DCard({
  children,
  className = '',
  maxTiltDeg = 7,
  glowTone = 'emerald',
}: Perspective3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const [tiltEnabled, setTiltEnabled] = useState<boolean>(canEnableTilt);

  const animRef = useRef({
    rafId: null as number | null,
    currentRx: 0,
    currentRy: 0,
    targetRx: 0,
    targetRy: 0,
    currentGx: 50,
    currentGy: 50,
    targetGx: 50,
    targetGy: 50,
    currentGlow: 0,
    targetGlow: 0,
    hovering: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const anim = animRef.current;
    const pointerMq = window.matchMedia(INTERACTIVE_POINTER_QUERY);
    const motionMq = window.matchMedia(REDUCED_MOTION_QUERY);

    const syncCapability = () => {
      const next = pointerMq.matches && !motionMq.matches;
      setTiltEnabled(next);

      if (!next) {
        if (anim.rafId !== null) {
          window.cancelAnimationFrame(anim.rafId);
          anim.rafId = null;
        }
        anim.currentRx = 0;
        anim.currentRy = 0;
        anim.targetRx = 0;
        anim.targetRy = 0;
        anim.currentGlow = 0;
        anim.targetGlow = 0;
        anim.hovering = false;

        if (cardRef.current) {
          cardRef.current.style.transform = 'none';
        }
        if (glowRef.current) {
          glowRef.current.style.opacity = '0';
        }
      }
    };

    syncCapability();
    pointerMq.addEventListener('change', syncCapability);
    motionMq.addEventListener('change', syncCapability);

    return () => {
      pointerMq.removeEventListener('change', syncCapability);
      motionMq.removeEventListener('change', syncCapability);
      if (anim.rafId !== null) {
        window.cancelAnimationFrame(anim.rafId);
        anim.rafId = null;
      }
    };
  }, []);

  const scheduleFrame = () => {
    const anim = animRef.current;
    if (anim.rafId !== null) {
      return;
    }

    const tick = () => {
      const state = animRef.current;
      const card = cardRef.current;
      if (!card) {
        state.rafId = null;
        return;
      }

      const ease = state.hovering ? 0.18 : 0.12;
      state.currentRx += (state.targetRx - state.currentRx) * ease;
      state.currentRy += (state.targetRy - state.currentRy) * ease;
      state.currentGx += (state.targetGx - state.currentGx) * ease;
      state.currentGy += (state.targetGy - state.currentGy) * ease;
      state.currentGlow += (state.targetGlow - state.currentGlow) * ease;

      const settled =
        Math.abs(state.targetRx - state.currentRx) < 0.015 &&
        Math.abs(state.targetRy - state.currentRy) < 0.015 &&
        Math.abs(state.targetGlow - state.currentGlow) < 0.01;

      if (settled && !state.hovering && state.targetRx === 0 && state.targetRy === 0) {
        state.currentRx = 0;
        state.currentRy = 0;
        state.currentGlow = 0;
        card.style.transform = 'none';
        if (glowRef.current) {
          glowRef.current.style.opacity = '0';
        }
        state.rafId = null;
        return;
      }

      card.style.transform = `perspective(1200px) rotateX(${state.currentRx.toFixed(3)}deg) rotateY(${state.currentRy.toFixed(3)}deg)`;

      if (glowRef.current && glowTone !== 'none') {
        glowRef.current.style.opacity = state.currentGlow.toFixed(3);
        glowRef.current.style.background = buildGlowBackground(
          glowTone,
          state.currentGx,
          state.currentGy,
        );
      }

      state.rafId = window.requestAnimationFrame(tick);
    };

    anim.rafId = window.requestAnimationFrame(tick);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || maxTiltDeg <= 0) {
      return;
    }
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
      return;
    }

    const card = cardRef.current;
    if (!card) {
      return;
    }

    const rect = card.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

    const anim = animRef.current;
    anim.hovering = true;
    anim.targetRx = -ny * 2 * maxTiltDeg;
    anim.targetRy = nx * 2 * maxTiltDeg;
    anim.targetGx = (nx + 0.5) * 100;
    anim.targetGy = (ny + 0.5) * 100;
    anim.targetGlow = 1;

    scheduleFrame();
  };

  const handlePointerLeave = () => {
    const anim = animRef.current;
    anim.hovering = false;
    anim.targetRx = 0;
    anim.targetRy = 0;
    anim.targetGlow = 0;

    if (tiltEnabled) {
      scheduleFrame();
    } else if (cardRef.current) {
      cardRef.current.style.transform = 'none';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={tiltEnabled ? { willChange: 'transform' } : { transform: 'none' }}
      className={`relative ${className}`}
    >
      {children}
      {glowTone !== 'none' && (
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] opacity-0"
        />
      )}
    </div>
  );
}
