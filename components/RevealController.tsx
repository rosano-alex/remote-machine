"use client";

import { useEffect } from "react";

export default function RevealController() {
  useEffect(() => {
    let io: IntersectionObserver | undefined;

    function startReveal() {
      const revealEls = document.querySelectorAll<HTMLElement>(".reveal");

      revealEls.forEach((el) => {
        let i = 0;
        let sib = el.previousElementSibling;
        while (sib) {
          if (sib.classList.contains("reveal")) i++;
          sib = sib.previousElementSibling;
        }
        el.style.transitionDelay = Math.min(i, 6) * 160 + "ms";
      });

      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(
          (entries) => {
            entries.forEach((e) => {
              if (e.isIntersecting) {
                e.target.classList.add("in-view");
                io?.unobserve(e.target);
              }
            });
          },
          { threshold: 0.12, rootMargin: "0px 0px -60px 0px" },
        );
        revealEls.forEach((el) => io?.observe(el));
      } else {
        revealEls.forEach((el) => el.classList.add("in-view"));
      }
    }

    if (document.body.classList.contains("intro-lock")) {
      window.addEventListener("intro:complete", startReveal, { once: true });
    } else {
      startReveal();
    }

    return () => {
      window.removeEventListener("intro:complete", startReveal);
      io?.disconnect();
    };
  }, []);

  return null;
}
