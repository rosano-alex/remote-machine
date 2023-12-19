"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function RevealController() {
  // Re-run on every route change: this lives in the root layout, so it is
  // mounted once, and a client-side navigation (e.g. /frontier -> /) renders
  // new .reveal elements that the original observer never saw.
  const pathname = usePathname();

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

    startReveal();

    return () => {
      io?.disconnect();
    };
  }, [pathname]);

  return null;
}
