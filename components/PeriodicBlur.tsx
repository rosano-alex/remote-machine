"use client";

import { useEffect, useRef } from "react";

const INTERVAL_MS = 17000;
const DURATION_MS = 2000;

export default function PeriodicBlur() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    function startBlurCycle() {
      interval = setInterval(() => {
        document.body.classList.add("page-blur-active", "page-shake-active");
        timeoutRef.current = setTimeout(() => {
          document.body.classList.remove("page-blur-active", "page-shake-active");
        }, DURATION_MS);
      }, INTERVAL_MS);
    }

    if (document.body.classList.contains("intro-lock")) {
      window.addEventListener("intro:complete", startBlurCycle, { once: true });
    } else {
      startBlurCycle();
    }

    return () => {
      window.removeEventListener("intro:complete", startBlurCycle);
      clearInterval(interval);
      clearTimeout(timeoutRef.current);
      document.body.classList.remove("page-blur-active", "page-shake-active");
    };
  }, []);

  return null;
}
