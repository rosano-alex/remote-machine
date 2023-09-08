import { skillGroups } from "@/data/content";

export default function Skills() {
  return (
    <section id="skills">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow">Toolkit</p>
          <h2>The stack, end to end.</h2>
        </div>
        <div className="skill-groups">
          {skillGroups.map((group) => (
            <div className="skill-group reveal" key={group.title}>
              <h3>{group.title}</h3>
              <div className="skill-tags">
                {group.skills.map((skill) => (
                  <span className="tag" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
