import { site } from "@/data/content";

export default function SiteFooter() {
  return (
    <footer>
      <div className="wrap foot-row reveal">
        <span>© 2026 {site.name} · {site.location}</span>
        <div className="foot-links">
          <a href={`mailto:${site.email}`}>Email</a>
          <a href={site.github} target="_blank" rel="noopener">
            GitHub
          </a>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
