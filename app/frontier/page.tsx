import type { Metadata } from "next";
import Link from "next/link";
import NodeCanvas from "@/components/NodeCanvas";
import SiteFooter from "@/components/SiteFooter";
import { site } from "@/data/content";

export const metadata: Metadata = {
  title: "Frontier · Alex Rosano",
  description: "Frontier — video in progress. Check back Monday, November 9.",
};

export default function Frontier() {
  return (
    <>
      <header className="site">
        <div className="wrap bar reveal reveal-down">
          <nav className="links">
            <Link href="/">← Home</Link>
            <a href={`mailto:${site.email}`} className="btn nav-cta">
              Email me
            </a>
          </nav>
        </div>
      </header>

      <main id="top" className="frontier">
        <section className="hero no-border">
          <div className="hero-glow" aria-hidden="true" />
          <NodeCanvas />
          <div className="wrap hero-inner frontier-inner">
            <p className="eyebrow reveal">Frontier</p>
            <h1 className="frontier-title reveal">
              Video in <span className="name-accent-letter">progress</span>.
            </h1>
            <p className="tagline reveal">
              Check back <strong>Monday, November 9</strong>.
            </p>
            <div className="hero-cta reveal">
              <Link href="/" className="btn btn-solid">
                Back to the site
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
