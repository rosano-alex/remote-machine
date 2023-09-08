import { ossProjects } from "@/data/content";

export default function OpenSource() {
  return (
    <section id="oss">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow">Open source</p>
          <h2>Small tools, released.</h2>
        </div>
        <div className="oss-grid">
          {ossProjects.map((project) => (
            <div className="oss-card reveal" key={project.name}>
              <span className="oname">{project.name}</span>
              <p>{project.description}</p>
              <a className="gh" href={project.url} target="_blank" rel="noopener">
                {project.url.replace("https://", "")} →
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
