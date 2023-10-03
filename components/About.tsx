"use client";

import { useEffect, useRef } from "react";
import { pillars } from "@/data/content";

export default function About() {
  const secondVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      secondVideoRef.current?.play();
    }, 15000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section id="about">
      <div className="wrap about-grid">
        <div>
          <p className="eyebrow reveal">About</p>
          <h2
            className="section-head-standalone reveal"
            style={{ fontSize: "clamp(1.9rem,4vw,2.75rem)", lineHeight: 1.1, marginBottom: "1.25rem" }}
          >
            Darwin apporoved evolution
          </h2>
          <p className="lede reveal">
            <strong>Software architect</strong> who has spent almost two decades building the systems underneath
            consumer products (data platforms, distributed backends, cloud infrastructure), and the last few
            years pointing that same discipline at agentic AI.
          </p>
          <div className="about-body reveal">
            <p>
              Most recently that&apos;s meant building a multi-agent autonomous trading platform with hard
              boundaries between strategy, validation, execution, and governance, and a React Native app that
              syncs to clinical simulation hardware in real time. Before that, fourteen years at Warner Bros.
              Discovery, architecting platforms that carried Bleacher Report, NBA Digital, and TNT Sports across
              eight device platforms at once.
            </p>
            <p>
              I&apos;m most useful on problems where the constraints are real: scale, reliability, or a system that
              has to outlive the person who built it.
            </p>
          </div>
        </div>

        <div className="about-media-stack reveal">
          <div className="about-media">
            <video src="/grau.mp4" autoPlay loop muted playsInline />
          </div>
          <div className="about-media about-media-delayed">
            <video ref={secondVideoRef} src="/grau.mp4" loop muted playsInline />
          </div>
        </div>
      </div>
    </section>
  );
}
