"use client";

import { site } from "@/data/content";

export default function SiteHeader() {
  return (
    <header className="site">
      <div className="wrap bar reveal reveal-down">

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
        </nav>
      </div>
    </header>
  );
}
