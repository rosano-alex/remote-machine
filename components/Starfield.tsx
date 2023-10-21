"use client";

import { useEffect, useRef } from "react";

const STAR_COUNT = 340;
const UFO_COUNT = 1; // one per side — the alternation below needs a pair
const SATELLITE_COUNT = 2;
const UFO_IMAGES = ["/sky/ufo-1.webp", "/sky/ufo-2.webp", "/sky/ufo-3.webp"];

export default function Starfield() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < STAR_COUNT; i++) {
      const star = document.createElement("span");
      star.className = "star";
      const size = (Math.random() * 2 + .8).toFixed(1.4) + "px";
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

    // Alternate sides from a random starting side, so any two UFOs on screen
    // enter from opposite edges.
    const flip = Math.random() < 0.5 ? 0 : 1;

    for (let i = 0; i < UFO_COUNT; i++) {
      const ufo = document.createElement("img");
      ufo.src = UFO_IMAGES[Math.floor(Math.random() * UFO_IMAGES.length)];
      ufo.alt = "";
      ufo.draggable = false;
      ufo.className = "ufo" + (i % 2 === flip ? " ufo--rtl" : "");

      // Where it comes to rest, in vw from the edge it entered from. The craft
      // is anchored 14vw outside that edge, so 62 lands it on screen centre
      // from either direction; the spread is just enough to look unplanned.
      ufo.style.setProperty("--x", (Math.random() * 10 + 57).toFixed(2));
      // Both now rest at centre, so stack them in separate horizontal bands
      // instead of letting two craft hover in the same spot.
      const band = 35 / UFO_COUNT;
      const randa = Math.floor(Math.random() * (68 - 15 + 1)) + 14 * Math.random();
      ufo.style.setProperty("--y", (randa + i * band + Math.random() * band).toFixed(2) + "%");
      // Cruising size; --zoom-in multiplies it for the fly-in and the exit.
      ufo.style.setProperty("--size", (Math.random() * 15 + 42).toFixed(1) + "px");
      ufo.style.setProperty("--zoom-in", (Math.random() * 2.98 + 4.36).toFixed(2));
      ufo.style.setProperty("--dur", (Math.random() * 3 + 11).toFixed(2) + "s");
      ufo.style.setProperty("--delay", (Math.random() * -70).toFixed(2) + "s");
      ufo.style.setProperty("--bob", (Math.random() * 24 + 4).toFixed(1) + "px");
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
