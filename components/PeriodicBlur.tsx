"use client";

import { useEffect, useRef } from "react";

const INTERVAL_MS = 17000;
const DURATION_MS = 2000;

export default function PeriodicBlur() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const audioPlayingRef = useRef(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    function clearBlur() {
      clearTimeout(timeoutRef.current);
      document.body.classList.remove("page-blur-active", "page-shake-active");
    }

    function startBlurCycle() {
      interval = setInterval(() => {
        if (!audioPlayingRef.current) return;
        document.body.classList.add("page-blur-active", "page-shake-active");
        timeoutRef.current = setTimeout(() => {
          document.body.classList.remove("page-blur-active", "page-shake-active");
        }, DURATION_MS);
      }, INTERVAL_MS);
    }

    function onAudioPlay() {
      audioPlayingRef.current = true;
    }
    function onAudioPause() {
      audioPlayingRef.current = false;
      clearBlur();
    }

    window.addEventListener("audio:play", onAudioPlay);
    window.addEventListener("audio:pause", onAudioPause);

    if (document.body.classList.contains("intro-lock")) {
      window.addEventListener("intro:complete", startBlurCycle, { once: true });
    } else {
      startBlurCycle();
    }

    return () => {
      window.removeEventListener("intro:complete", startBlurCycle);
      window.removeEventListener("audio:play", onAudioPlay);
      window.removeEventListener("audio:pause", onAudioPause);
      clearInterval(interval);
      clearBlur();
    };
  }, []);

  return null;
}
