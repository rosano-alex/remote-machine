import { site } from "@/data/content";

export default function Contact() {
  return (
    <section id="contact" className="no-border">
      <div className="wrap contact-inner">
        <p className="eyebrow reveal">Contact</p>
        <h2 className="reveal">Let&apos;s build something that outlasts us.</h2>
        <div className="hero-cta reveal">
          <a href={`mailto:${site.email}`} className="btn btn-solid">
            {site.email}
          </a>
          <a href={site.github} className="btn" target="_blank" rel="noopener">
            GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
