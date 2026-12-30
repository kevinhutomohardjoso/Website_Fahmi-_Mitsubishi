import { useCallback, useMemo } from 'react';

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function canHoverTilt() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !prefersReducedMotion()
  );
}

/**
 * Efek 2: 3D tilt halus pada pointer move (otomatis nonaktif di layar sentuh & reduced-motion).
 */
export function useTilt3D({ maxDeg = 5, perspective = 900 } = {}) {
  const onPointerMove = useCallback(
    (e) => {
      if (!canHoverTilt()) return;
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      const rotateY = (px * 2 * maxDeg).toFixed(2);
      const rotateX = (-py * 2 * maxDeg).toFixed(2);
      el.style.transform = `perspective(${perspective}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    },
    [maxDeg, perspective]
  );

  const onPointerLeave = useCallback((e) => {
    e.currentTarget.style.transform = '';
  }, []);

  return useMemo(
    () => ({ onPointerMove, onPointerLeave }),
    [onPointerMove, onPointerLeave]
  );
}
