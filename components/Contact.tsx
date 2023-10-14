import { site } from "@/data/content";

export default function Contact() {
  return (
    <section id="contact" className="no-border">
      <div className="wrap contact-inner">
        <p className="eyebrow reveal">Contact</p>
        <h2 className="reveal">Contact</h2>
        <div className="hero-cta reveal">
          <a href={`mailto:${site.email}`} className="btn btn-solid">
            {site.email}
          </a>
        </div>
      </div>
    </section>
  );
}
