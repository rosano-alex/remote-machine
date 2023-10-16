import { workItems } from "@/data/content";
import TiltCard from "@/components/TiltCard";

export default function Work() {
  return (
    <section id="work">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow">Selected work</p>
          <h2>Spotlight</h2>
        </div>
        <div className="work-grid">
          {workItems.map((item) => (
            <TiltCard className="card reveal" key={item.title}>
              <div className="card-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt={`${item.title} logo`} loading="lazy" />
              </div>
              <div className="card-top">
                <span className="card-tag">{item.tag}</span>
                <span className="card-period">{item.period}</span>
              </div>
              <h3>{item.title}</h3>
              <p className="desc">{item.description}</p>
              <div className="tagset">
                {item.stack.map((tech) => (
                  <span className="tag" key={tech}>
                    {tech}
                  </span>
                ))}
              </div>
            </TiltCard>
          ))}
        </div>
      </div>
    </section>
  );
}
