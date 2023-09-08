"use client";

import { useState } from "react";
import { workItems } from "@/data/content";
import TiltCard from "@/components/TiltCard";
import Lightbox from "@/components/Lightbox";

export default function Work() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [imageIndex, setImageIndex] = useState(0);

  const active = activeIndex !== null ? workItems[activeIndex] : null;

  return (
    <section id="work">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow">Selected work</p>
          <h2>Four systems, four different constraints.</h2>
        </div>
        <div className="work-grid">
          {workItems.map((item, i) => (
            <TiltCard
              className="card reveal"
              key={item.title}
              onClick={() => {
                setActiveIndex(i);
                setImageIndex(0);
              }}
            >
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
      {active && (
        <Lightbox
          title={active.title}
          images={active.images}
          index={imageIndex}
          onClose={() => setActiveIndex(null)}
          onNavigate={setImageIndex}
        />
      )}
    </section>
  );
}
