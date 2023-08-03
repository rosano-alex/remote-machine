import { experience } from "@/lib/data";
import { Lightbox } from "@/components/Lightbox";

function TechPills({ tech }: { tech: string[] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-1.5">
      {tech.map((item) => (
        <li
          key={item}
          className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[11px] text-muted"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Experience() {
  return (
    <section id="experience" className="border-b border-border">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="font-mono text-xs uppercase tracking-widest text-accent">
          Experience
        </h2>

        <div className="mt-8 space-y-16">
          {experience.map((entry) => (
            <div
              key={entry.company}
              className="relative border-l border-border pl-8"
            >
              <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-accent bg-background" />

              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-medium text-foreground">
                    {entry.company}
                  </h3>
                  <Lightbox title={entry.company} image={entry.image} />
                </div>
                <span className="font-mono text-xs text-muted">
                  {entry.dates}
                </span>
              </div>
              <p className="text-sm text-muted">
                {entry.role}
                {entry.location ? ` · ${entry.location}` : ""}
              </p>

              {entry.standalone && (
                <div className="mt-4">
                  {entry.bullets && (
                    <ul className="space-y-2">
                      {entry.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex gap-2.5 text-sm leading-relaxed text-muted"
                        >
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                  {entry.tech && <TechPills tech={entry.tech} />}
                </div>
              )}

              {entry.subRoles && (
                <div className="mt-6 space-y-8">
                  {entry.subRoles.map((sub) => (
                    <div
                      key={sub.team}
                      className="rounded-2xl border border-border bg-surface p-5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-medium text-foreground">
                            {sub.team}
                          </h4>
                          <Lightbox title={sub.team} image={sub.image} />
                        </div>
                        <span className="text-xs text-muted">{sub.role}</span>
                      </div>
                      <ul className="mt-3 space-y-2">
                        {sub.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex gap-2.5 text-sm leading-relaxed text-muted"
                          >
                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                            {bullet}
                          </li>
                        ))}
                      </ul>
                      <TechPills tech={sub.tech} />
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
