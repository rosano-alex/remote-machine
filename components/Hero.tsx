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
          I design and build <strong>distributed systems</strong>, <strong>agentic AI platforms</strong>, and
          products that ship to every screen, from GraphQL subgraphs serving millions of requests a second to
          autonomous trading agents that know when <em>not</em> to trade.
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
