"use client";

import { useEffect, useRef, useState } from "react";

const INTERVAL_MS = 17000;
const DURATION_MS = 2000;

export default function PeriodicBlur() {
  const [blurred, setBlurred] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    function startBlurCycle() {
      interval = setInterval(() => {
        setBlurred(true);
        document.body.classList.add("page-shake-active");
        timeoutRef.current = setTimeout(() => {
          setBlurred(false);
          document.body.classList.remove("page-shake-active");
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
      document.body.classList.remove("page-shake-active");
    };
  }, []);

  return <div className={`page-blur${blurred ? " active" : ""}`} aria-hidden="true" />;
}
