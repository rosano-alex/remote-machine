"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/data/content";

export default function SiteHeader() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [hintHidden, setHintHidden] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.6;

    const onPlay = () => {
      setPlaying(true);
      setHintHidden(true);
      window.dispatchEvent(new Event("audio:play"));
    };
    const onPause = () => {
      setPlaying(false);
      window.dispatchEvent(new Event("audio:pause"));
    };
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    function startOnIntroComplete() {
      audio?.play().catch(() => {});
    }
    window.addEventListener("intro:complete", startOnIntroComplete, { once: true });

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      window.removeEventListener("intro:complete", startOnIntroComplete);
    };
  }, []);

  function toggleAudio() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }

  return (
    <header className="site">
      <div className="wrap bar reveal reveal-down">
        <a href="#top" className="mark">
          ALEX<strong>·</strong>ROSANO
        </a>
        <nav className="links">
          <a href="#about">About</a>
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#skills">Toolkit</a>
          <a href="#oss" style={{ display: "none" }} className="oss-nav">
            OSS
          </a>
          <a href={`mailto:${site.email}`} className="btn nav-cta">
            Email me
          </a>
          <span id="audio-hint" className={`audio-hint${hintHidden ? " hidden" : ""}`}>
            click for sound
          </span>
          <button
            type="button"
            id="audio-toggle"
            className={`audio-btn${playing ? " playing" : ""}`}
            aria-pressed={playing}
            aria-label={playing ? "Pause ambient soundtrack" : "Play ambient soundtrack"}
            onClick={toggleAudio}
          >
            <span className="audio-bars" aria-hidden="true">
              <i></i>
              <i></i>
              <i></i>
            </span>
          </button>
          <audio ref={audioRef} id="bg-audio" loop preload="auto" src="/audio/gogo.mp3" />
        </nav>
      </div>
    </header>
  );
}
