"use client";

import { useEffect, useRef } from "react";

const STAR_COUNT = 340;
/* Sightings are tuned by average craft on screen, not just pool size, since the
   pool is integer-quantised and the idle gap is not. A pass is visible for a
   measured 11.13s on average (the tail of every pattern is held at opacity 0),
   so density = UFO_COUNT * 11.13 / (11.13 + mean idle gap). At 3 craft and a
   12.6s mean gap that is 1.41 on screen, 34% below the 2.13 of the original
   4-craft / 9.75s-gap setup. Change one and re-solve the other. */
const UFO_COUNT = 3;
const SATELLITE_COUNT = 2;
const UFO_IMAGES = ["/sky/ufo-1.webp", "/sky/ufo-2.webp", "/sky/ufo-3.webp"];

const rand = (min: number, max: number) => Math.random() * (max - min) + min;

/** The five flight patterns, each with the ranges that suit its choreography.
 *  y is where the craft enters vertically; p3 drops 34vh and p4 arcs 11vh up,
 *  so their bands are pulled away from the edges they travel toward. */
type Pattern = {
  cls: string;
  dur: [number, number]; // seconds for one pass
  x: [number, number]; // rest point, vw from the entry edge
  y: [number, number]; // entry height, % of viewport
  size: [number, number]; // px at cruising scale
  zoom: [number, number]; // --zoom-in: the big "in your face" scale
  near: [number, number]; // --zoom-near: the softer mid-flight lean-in
  bob: [number, number]; // px of vertical play
  tilt: [number, number]; // deg of bank through turns
};

const PATTERNS: Pattern[] = [
  // 1 — hover & bolt: streak in huge, settle, hang bobbing, then bolt out far side
  {
    cls: "ufo--p1",
    dur: [12, 19],
    x: [50, 70],
    y: [10, 62],
    size: [40, 60],
    zoom: [5, 9],
    near: [1.3, 1.9],
    bob: [6, 26],
    tilt: [4, 9],
  },
  // 2 — zigzag scout: never stops, hard jinks all the way across
  {
    cls: "ufo--p2",
    dur: [7, 12],
    x: [0, 0],
    y: [14, 66],
    size: [30, 46],
    zoom: [3, 5],
    near: [1.5, 2.4],
    bob: [5, 13],
    tilt: [5, 12],
  },
  // 3 — drop & dart: level entry, dead stop, plummet, then steep exit upward
  {
    cls: "ufo--p3",
    dur: [11, 17],
    x: [40, 72],
    y: [6, 34],
    size: [38, 58],
    zoom: [4, 7.5],
    near: [1.15, 1.6],
    bob: [5, 16],
    tilt: [5, 11],
  },
  // 4 — arc pass: a pure fly-by, parabola across the sky, no stop at all
  {
    cls: "ufo--p4",
    dur: [9, 15],
    x: [0, 0],
    y: [28, 60],
    size: [34, 54],
    // p4 uses --zoom-in as its nearest-approach scale, not an entry streak.
    zoom: [1.8, 3.2],
    near: [1.4, 1.4],
    bob: [4, 10],
    tilt: [6, 14],
  },
  // 5 — peek & retreat: creeps in, wobbles, gets spooked, leaves the way it came
  {
    cls: "ufo--p5",
    dur: [14, 22],
    x: [34, 62],
    y: [12, 68],
    size: [36, 56],
    zoom: [4.5, 8],
    near: [1.6, 2.6],
    bob: [7, 20],
    tilt: [3, 8],
  },
];

const PATTERN_CLASSES = PATTERNS.map((p) => p.cls);

/** Re-rolls everything about one craft: which pattern it flies, which edge it
 *  enters from, where it sits, how big it is and how long the pass takes. */
function dressUfo(ufo: HTMLImageElement) {
  const p = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];

  ufo.src = UFO_IMAGES[Math.floor(Math.random() * UFO_IMAGES.length)];
  ufo.classList.remove(...PATTERN_CLASSES);

  ufo.style.setProperty("--dir", Math.random() < 0.5 ? "1" : "-1");
  ufo.style.setProperty("--x", rand(p.x[0], p.x[1]).toFixed(2));
  ufo.style.setProperty("--y", rand(p.y[0], p.y[1]).toFixed(2) + "%");
  ufo.style.setProperty("--size", rand(p.size[0], p.size[1]).toFixed(1) + "px");
  ufo.style.setProperty("--zoom-in", rand(p.zoom[0], p.zoom[1]).toFixed(2));
  ufo.style.setProperty("--zoom-near", rand(p.near[0], p.near[1]).toFixed(2));
  ufo.style.setProperty("--bob", rand(p.bob[0], p.bob[1]).toFixed(1) + "px");
  ufo.style.setProperty("--tilt", rand(p.tilt[0], p.tilt[1]).toFixed(1) + "deg");
  ufo.style.setProperty("--dur", rand(p.dur[0], p.dur[1]).toFixed(2) + "s");

  // Restart the animation from zero even when the new pattern matches the old.
  void ufo.offsetWidth;
  ufo.classList.add(p.cls);
}

export default function Starfield() {
  const skyRef = useRef<HTMLDivElement>(null);
  const ufoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sky = skyRef.current;
    const ufoLayer = ufoRef.current;
    if (!sky || !ufoLayer) return;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < STAR_COUNT; i++) {
      const star = document.createElement("span");
      star.className = "star";
      const size = (Math.random() * 2 + 0.8).toFixed(1) + "px";
      const delay = (Math.random() * 52).toFixed(1) + "s";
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

    sky.appendChild(frag);

    // Each craft runs one pass, then waits a random beat and is re-rolled. The
    // stagger on the first pass keeps them from all launching together on load.
    const timers: ReturnType<typeof setTimeout>[] = [];
    const ufoFrag = document.createDocumentFragment();

    for (let i = 0; i < UFO_COUNT; i++) {
      const ufo = document.createElement("img");
      ufo.alt = "";
      ufo.draggable = false;
      ufo.className = "ufo";
      ufo.src = UFO_IMAGES[Math.floor(Math.random() * UFO_IMAGES.length)];

      const launch = () => dressUfo(ufo);
      const queue = (min: number, max: number) => {
        timers.push(setTimeout(launch, rand(min, max)));
      };

      ufo.addEventListener("animationend", () => {
        ufo.classList.remove(...PATTERN_CLASSES);
        queue(5350, 19850);
      });

      queue(200, 11000);
      ufoFrag.appendChild(ufo);
    }

    ufoLayer.appendChild(ufoFrag);

    return () => {
      timers.forEach(clearTimeout);
      sky.innerHTML = "";
      ufoLayer.innerHTML = "";
    };
  }, []);

  return (
    <>
      <div className="starfield" id="starfield" aria-hidden="true" ref={skyRef} />
      {/* Own layer so the craft can sit above every other element on the page —
          .starfield is z-index:-1 and would trap them behind the content. */}
      <div className="ufo-layer" aria-hidden="true" ref={ufoRef} />
    </>
  );
}
