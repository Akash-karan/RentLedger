import React, { useEffect, useRef, useState, useCallback } from 'react';

interface FloatingHeroObject3DProps {
  isDarkMode?: boolean;
  position?: 'left' | 'right';
  imageSrc?: string;
  altText?: string;
  floatPhase?: number;
  className?: string;
}

export const FloatingHeroObject3D: React.FC<FloatingHeroObject3DProps> = ({ 
  isDarkMode = true,
  position = 'right',
  imageSrc = '/hero-3d-property-cutout.png?v=v3-perfect',
  altText = '3D Smart Rent Property Element',
  floatPhase = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const elementRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  // Position state (coordinates relative to the parent hero wrapper)
  const posRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const velRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const isInitializedRef = useRef(false);
  const hasInteractedRef = useRef(false);

  // Inertial tilt state for authentic 3D perspective
  const tiltRef = useRef<{ rx: number; ry: number; rz: number }>({ rx: 0, ry: 0, rz: 0 });
  const tiltVelRef = useRef<{ rx: number; ry: number; rz: number }>({ rx: 0, ry: 0, rz: 0 });

  // Initialize position to the middle in the vertical axis
  const initPosition = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const parent = container.parentElement;
    if (!parent) return;

    const parentRect = parent.getBoundingClientRect();
    const objWidth = container.offsetWidth || 212;
    const objHeight = container.offsetHeight || Math.round(objWidth * 0.7) || 148;

    // Centered vertically in the hero container + 80px down (moved further 40px down)
    const maxY = Math.max(16, parentRect.height - objHeight - 16);
    const middleY = Math.max(16, Math.min(maxY, Math.round((parentRect.height - objHeight) / 2) + 80));

    if (position === 'left') {
      // Desktop: left side of the hero section (shifted +25px toward center content)
      if (parentRect.width >= 1024) {
        posRef.current = {
          x: 61,
          y: middleY,
        };
      } else if (parentRect.width >= 768) {
        posRef.current = {
          x: 45,
          y: middleY,
        };
      } else {
        // Mobile / smaller screens
        posRef.current = {
          x: Math.max(8, (parentRect.width - objWidth) / 2),
          y: middleY,
        };
      }
    } else {
      // Desktop: right side of the hero section (shifted 25px inward toward center content)
      if (parentRect.width >= 1024) {
        posRef.current = {
          x: Math.max(16, parentRect.width - objWidth - 61),
          y: middleY,
        };
      } else if (parentRect.width >= 640) {
        posRef.current = {
          x: Math.max(16, parentRect.width - objWidth - 45),
          y: middleY,
        };
      } else {
        // Mobile: centered horizontally
        posRef.current = {
          x: Math.max(8, (parentRect.width - objWidth) / 2),
          y: middleY,
        };
      }
    }

    container.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;
    isInitializedRef.current = true;
  }, [position]);

  useEffect(() => {
    initPosition();

    // Re-check layout after fonts/DOM paint to guarantee true vertical middle
    const rafId = requestAnimationFrame(() => {
      if (!hasInteractedRef.current) {
        initPosition();
      }
    });
    const timerId = setTimeout(() => {
      if (!hasInteractedRef.current) {
        initPosition();
      }
    }, 120);

    const handleResize = () => {
      const container = containerRef.current;
      if (!container) return;
      const parent = container.parentElement;
      if (!parent) return;

      const parentRect = parent.getBoundingClientRect();
      const objWidth = container.offsetWidth || 212;
      const objHeight = container.offsetHeight || Math.round(objWidth * 0.7) || 148;

      if (!hasInteractedRef.current) {
        initPosition();
        return;
      }

      const maxX = Math.max(16, parentRect.width - objWidth - 16);
      const maxY = Math.max(16, parentRect.height - objHeight - 16);

      posRef.current.x = Math.max(16, Math.min(posRef.current.x, maxX));
      posRef.current.y = Math.max(16, Math.min(posRef.current.y, maxY));
      container.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;
    };

    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
    };
  }, [initPosition]);

  // ===========================================================================
  // 60FPS Low-Gravity Physics & 3D Tilt Render Loop
  // ===========================================================================
  useEffect(() => {
    const container = containerRef.current;
    const element = elementRef.current;
    const shadow = shadowRef.current;
    if (!container || !element) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId: number;
    const startTime = performance.now();

    const loop = () => {
      animId = requestAnimationFrame(loop);

      const now = performance.now();
      const t = (now - startTime) / 1000;

      // -----------------------------------------------------------------------
      // 1. Post-Drag Momentum Gliding & Boundary Bouncing Across Hero
      // -----------------------------------------------------------------------
      if (!isDraggingRef.current && container.parentElement) {
        if (Math.abs(velRef.current.x) > 0.05 || Math.abs(velRef.current.y) > 0.05) {
          posRef.current.x += velRef.current.x;
          posRef.current.y += velRef.current.y;

          // Friction damping
          velRef.current.x *= 0.925;
          velRef.current.y *= 0.925;

          // Full-width hero bounding limits (allows moving across BOTH left & right halves)
          const parentRect = container.parentElement.getBoundingClientRect();
          const objWidth = container.offsetWidth || 212;
          const objHeight = container.offsetHeight || 148;

          const minX = 12;
          const maxX = Math.max(minX, parentRect.width - objWidth - 12);
          const minY = 12;
          const maxY = Math.max(minY, parentRect.height - objHeight - 12);

          // Soft bounce against boundaries
          if (posRef.current.x < minX) {
            posRef.current.x = minX;
            velRef.current.x = -velRef.current.x * 0.45;
          } else if (posRef.current.x > maxX) {
            posRef.current.x = maxX;
            velRef.current.x = -velRef.current.x * 0.45;
          }

          if (posRef.current.y < minY) {
            posRef.current.y = minY;
            velRef.current.y = -velRef.current.y * 0.45;
          } else if (posRef.current.y > maxY) {
            posRef.current.y = maxY;
            velRef.current.y = -velRef.current.y * 0.45;
          }

          container.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;
        }
      }

      // -----------------------------------------------------------------------
      // 2. Weightless Low-Gravity Floating Oscillation
      // -----------------------------------------------------------------------
      const floatOffsetY = prefersReducedMotion ? 0 : Math.sin(t * 1.35 + floatPhase) * 9; // ±9px vertical drift
      const floatOffsetX = prefersReducedMotion ? 0 : Math.cos(t * 0.85 + floatPhase) * 4.5; // ±4.5px horizontal drift

      const floatTiltX = prefersReducedMotion ? 0 : Math.sin(t * 0.95 + floatPhase) * 2.8; // ±2.8 deg pitch
      const floatTiltY = prefersReducedMotion ? 0 : Math.cos(t * 1.15 + floatPhase) * 3.6; // ±3.6 deg yaw
      const floatTiltZ = prefersReducedMotion ? 0 : Math.sin(t * 0.75 + floatPhase) * 1.8; // ±1.8 deg roll

      // -----------------------------------------------------------------------
      // 3. Dynamic Drag Inertia Tilt & Spring Damping
      // -----------------------------------------------------------------------
      tiltRef.current.rx += tiltVelRef.current.rx;
      tiltRef.current.ry += tiltVelRef.current.ry;
      tiltRef.current.rz += tiltVelRef.current.rz;
      tiltVelRef.current.rx *= 0.88;
      tiltVelRef.current.ry *= 0.88;
      tiltVelRef.current.rz *= 0.88;

      // Spring restore toward calm floating tilt (angled slightly inward toward hero center)
      const centerAngle = position === 'left' ? 3.2 : -2.5;
      const targetRx = floatTiltX + (isDraggingRef.current ? 4 : 0);
      const targetRy = floatTiltY + centerAngle;
      const targetRz = floatTiltZ;

      tiltRef.current.rx += (targetRx - tiltRef.current.rx) * 0.08;
      tiltRef.current.ry += (targetRy - tiltRef.current.ry) * 0.08;
      tiltRef.current.rz += (targetRz - tiltRef.current.rz) * 0.08;

      // Apply 3D perspective transform to the pure floating 3D object
      const scale = isDraggingRef.current ? 1.05 : 1.0;
      element.style.transform = `perspective(1000px) translate3d(${floatOffsetX}px, ${floatOffsetY}px, ${isDraggingRef.current ? 25 : 0}px) rotateX(${tiltRef.current.rx}deg) rotateY(${tiltRef.current.ry}deg) rotateZ(${tiltRef.current.rz}deg) scale(${scale})`;

      // Dynamic ground shadow breathes with height
      if (shadow) {
        const shadowScale = 1.0 - (floatOffsetY / 9) * 0.15;
        const shadowAlpha = 0.55 - (floatOffsetY / 9) * 0.15;
        shadow.style.transform = `scale(${Math.max(0.65, Math.min(1.35, shadowScale))})`;
        shadow.style.opacity = `${Math.max(0.2, Math.min(0.8, shadowAlpha))}`;
      }
    };

    loop();

    return () => cancelAnimationFrame(animId);
  }, []);

  // ===========================================================================
  // Pointer Drag Handlers (Smooth Dragging Across Left, Center & Right Halves)
  // ===========================================================================
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;

    hasInteractedRef.current = true;
    isDraggingRef.current = true;
    setIsDragging(true);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startPosX = posRef.current.x;
    const startPosY = posRef.current.y;

    let lastX = e.clientX;
    let lastY = e.clientY;
    let lastTime = performance.now();

    velRef.current = { x: 0, y: 0 };

    const target = e.currentTarget;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {}

    const onPointerMove = (moveEvent: PointerEvent) => {
      if (!isDraggingRef.current) return;

      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      const dx = moveEvent.clientX - lastX;
      const dy = moveEvent.clientY - lastY;

      // Instantaneous drag velocity for release momentum
      const instantVx = (dx / dt) * 16.6;
      const instantVy = (dy / dt) * 16.6;
      velRef.current = { x: instantVx, y: instantVy };

      // Inertia tilt impulse
      tiltVelRef.current.ry = Math.max(-14, Math.min(14, instantVx * 0.45));
      tiltVelRef.current.rx = Math.max(-10, Math.min(10, -instantVy * 0.45));
      tiltVelRef.current.rz = Math.max(-6, Math.min(6, -instantVx * 0.2));

      lastX = moveEvent.clientX;
      lastY = moveEvent.clientY;
      lastTime = now;

      // Update position
      const newX = startPosX + (moveEvent.clientX - startClientX);
      const newY = startPosY + (moveEvent.clientY - startClientY);

      // Clamp within parent bounds (full hero width and height)
      const parent = containerRef.current?.parentElement;
      if (parent && containerRef.current) {
        const parentRect = parent.getBoundingClientRect();
        const objWidth = containerRef.current.offsetWidth || 212;
        const objHeight = containerRef.current.offsetHeight || 148;

        const minX = 12;
        const maxX = Math.max(minX, parentRect.width - objWidth - 12);
        const minY = 12;
        const maxY = Math.max(minY, parentRect.height - objHeight - 12);

        posRef.current.x = Math.max(minX, Math.min(maxX, newX));
        posRef.current.y = Math.max(minY, Math.min(maxY, newY));
      } else {
        posRef.current.x = newX;
        posRef.current.y = newY;
      }

      if (containerRef.current) {
        containerRef.current.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;
      }
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      isDraggingRef.current = false;
      setIsDragging(false);

      try {
        target.releasePointerCapture(upEvent.pointerId);
      } catch {}

      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  return (
    <div 
      ref={containerRef}
      onPointerDown={handlePointerDown}
      className={`absolute top-0 left-0 z-30 select-none touch-none w-[168px] sm:w-[192px] lg:w-[212px] max-w-[85vw] ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
      style={{
        willChange: 'transform',
      }}
    >
      {/* Pure 3D Floating Object Container (No frame, no border box) */}
      <div 
        ref={elementRef}
        className="relative group transition-transform duration-75"
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
      >
        {/* Dynamic Ground Shadow Under the Floating Pedestal */}
        <div 
          ref={shadowRef}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[76%] h-4 bg-slate-900/40 dark:bg-black/70 blur-md rounded-full pointer-events-none transition-all duration-150"
        />

        {/* High-Resolution Isolated 3D Object (Crisp, zero-frame, pure transparent background) */}
        <img 
          src={imageSrc}
          alt={altText}
          draggable={false}
          onLoad={() => {
            if (!hasInteractedRef.current) {
              initPosition();
            }
          }}
          className="w-full h-auto object-contain block select-none pointer-events-none drop-shadow-[0_18px_28px_rgba(0,0,0,0.35)] dark:drop-shadow-[0_20px_35px_rgba(0,0,0,0.7)]"
          style={{
            imageRendering: 'auto',
          }}
        />
      </div>
    </div>
  );
};
