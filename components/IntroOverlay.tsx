"use client";

import { useEffect, useState } from "react";

const PRELOAD_MS = 3500;

type Phase = "loading" | "splash" | "done";

export default function IntroOverlay() {
  const [phase, setPhase] = useState<Phase>("loading");

  useEffect(() => {
    document.body.classList.add("intro-lock");
    const t = setTimeout(() => setPhase("splash"), PRELOAD_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase === "done") {
      document.body.classList.remove("intro-lock");
      window.dispatchEvent(new Event("intro:complete"));
    }
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div
      className={`intro-overlay${phase === "splash" ? " intro-overlay-splash" : ""}`}
      onClick={phase === "splash" ? () => setPhase("done") : undefined}
      role={phase === "splash" ? "button" : undefined}
      tabIndex={phase === "splash" ? 0 : undefined}
      onKeyDown={
        phase === "splash"
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") setPhase("done");
            }
          : undefined
      }
      aria-label={phase === "splash" ? "Click to start" : undefined}
    >
      {phase === "loading" ? (
        <div className="intro-preloader" aria-hidden="true">
          <span className="intro-preloader-dot" />
          <span className="intro-preloader-dot" />
          <span className="intro-preloader-dot" />
        </div>
      ) : (
        <p className="intro-splash-text">Click to start</p>
      )}
    </div>
  );
}
