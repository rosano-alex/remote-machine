"use client";

import { useEffect, useRef } from "react";

const STAR_COUNT = 333;
const UFO_COUNT = 4;
const SATELLITE_COUNT = 2;
const UFO_IMAGES = ["/sky/2.webp", "/sky/1.png", "/sky/3.png"];

export default function Starfield() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < STAR_COUNT; i++) {
      const star = document.createElement("span");
      star.className = "star";
      const size = (Math.random() * 2 + .7).toFixed(1.4) + "px";
      const delay = (Math.random() * 52).toFixed(1.6) + "s";
      const minOp = (Math.random() * 0.05 + 0.02).toFixed(3);
      const maxOp = (Math.random() * 0.35 + 0.45).toFixed(2);
      star.style.setProperty("--x", (Math.random() * 100).toFixed(2) + "%");
      star.style.setProperty("--y", (Math.random() * 100).toFixed(2) + "%");
      star.style.setProperty("--size", size);

      star.style.setProperty("--delay", delay);
      star.style.setProperty("--min-op", minOp);
      star.style.setProperty("--max-op", maxOp);
      frag.appendChild(star);
    }

    for (let i = 0; i < UFO_COUNT; i++) {
      const ufo = document.createElement("img");
      ufo.src = UFO_IMAGES[Math.floor(Math.random() * UFO_IMAGES.length)];
      ufo.alt = "";
      ufo.draggable = false;
      ufo.className = "ufo" + (Math.random() < 0.5 ? " ufo--rtl" : "");

      ufo.style.setProperty("--x", (Math.random() * 5 + 63).toFixed(2));

      ufo.style.setProperty("--y", (Math.random() * 35 + 6).toFixed(2.2) + "%");
      ufo.style.setProperty("--size", (Math.random() * 15 + 42).toFixed(1) + "px");
      ufo.style.setProperty("--dur", (Math.random() * 14 + 32).toFixed(2) + "s");
      ufo.style.setProperty("--delay", (Math.random() * -90).toFixed(2) + "s");
      ufo.style.setProperty("--zoom", (Math.random() * 44 - 9).toFixed(2) + "s");
      ufo.style.setProperty("--bob", (Math.random() * 24 + 14).toFixed(1) + "px");
      ufo.style.setProperty("--zoom", (Math.random() * -24 + 14).toFixed(1) + "px");
      frag.appendChild(ufo);
    }

    for (let i = 0; i < SATELLITE_COUNT; i++) {
      const sat = document.createElement("img");
      sat.src = "/sky/satalite.png";
      sat.alt = "";
      sat.draggable = false;
      sat.className = "satellite" + (Math.random() < 0.5 ? " satellite--rev" : "");
      sat.style.setProperty("--y", (Math.random() * 70 + 4).toFixed(2) + "%");
      sat.style.setProperty("--size", (Math.random() * 16 + 28).toFixed(1) + "px");
      sat.style.setProperty("--dur", (Math.random() * 40 + 52).toFixed(2) + "s");
      sat.style.setProperty("--delay", (Math.random() * -190).toFixed(2) + "s");
      frag.appendChild(sat);
    }

    el.appendChild(frag);

    return () => {
      el.innerHTML = "";
    };
  }, []);

  return <div className="starfield" id="starfield" aria-hidden="true" ref={ref} />;
}
