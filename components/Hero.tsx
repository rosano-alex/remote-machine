import NodeCanvas from "@/components/NodeCanvas";
import { site } from "@/data/content";

export default function Hero() {
  return (
    <section className="hero no-border">
      <div className="hero-glow" aria-hidden="true" />
      <NodeCanvas />
      <div className="wrap hero-inner">

        <h1 className="name reveal">
          A<span className="name-accent-letter">l</span>ex
          <br />
          Rosano
        </h1>
        <p className="tagline reveal">
          I design and ship <strong>React Native</strong> products across
          mobile, web, and connected TV, pairing strong mobile architecture
          with <strong>distributed systems</strong> and agentic AI platforms.
        </p>
        <div className="hero-cta reveal">
          <a href={`mailto:${site.email}`} className="btn btn-solid">
            {site.email}
          </a>
          <a href={site.github} className="btn btn-solid" target="_blank" rel="noopener">
            GitHub
          </a>
          <a href="#work" className="btn btn-solid">
            See the work ↓
          </a>
        </div>

      </div>
    </section>
  );
}
