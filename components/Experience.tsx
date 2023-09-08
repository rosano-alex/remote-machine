import { timeline } from "@/data/content";

export default function Experience() {
  return (
    <section id="experience">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow">Experience</p>
          <h2>Where it happened.</h2>
        </div>
        <div className="timeline">
          {timeline.map((item) => (
            <div className="tl-item reveal" key={item.title}>
              <p className="tl-date">{item.date}</p>
              <h3>{item.title}</h3>
              <p className="role-sub">{item.roleSub}</p>
              {item.roles && (
                <div className="tl-roles">
                  {item.roles.map((role) => (
                    <div className="tl-role reveal" key={role.title}>
                      <div className="rt">
                        <strong>{role.title}</strong>
                        <span>{role.role}</span>
                      </div>
                      <p>{role.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
