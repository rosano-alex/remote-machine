"use client";

import { useEffect, useRef } from "react";

const MAX_DEG = 14;
const MAX_TZ = 26;
const LERP = 0.12;

export default function TiltCard({
  className,
  children,
  onClick,
}: {
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const target = useRef({ rx: 0, ry: 0, tz: 0 });
  const current = useRef({ rx: 0, ry: 0, tz: 0 });

  useEffect(() => {
    // Touch devices never fire mousemove, so the loop would spin forever for
    // no visual change. Skip it and leave the card untransformed.
    if (window.matchMedia("(hover: none)").matches) return;

    let raf = requestAnimationFrame(tick);

    function tick() {
      const c = current.current;
      const t = target.current;
      c.rx += (t.rx - c.rx) * LERP;
      c.ry += (t.ry - c.ry) * LERP;
      c.tz += (t.tz - c.tz) * LERP;

      const el = ref.current;
      if (el) {
        el.style.transform = `perspective(1000px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) translateZ(${c.tz.toFixed(2)}px)`;
      }
      raf = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(raf);
  }, []);

  function onMouseMove(e: React.MouseEvent<HTMLElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    target.current = { rx: -py * MAX_DEG, ry: px * MAX_DEG, tz: MAX_TZ };
  }

  function onMouseLeave() {
    target.current = { rx: 0, ry: 0, tz: 0 };
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (!onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <article
      ref={ref}
      className={className}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      onKeyDown={onClick ? onKeyDown : undefined}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {children}
    </article>
  );
}
