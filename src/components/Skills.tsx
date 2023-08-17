import { skillGroups } from "@/lib/data";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion";

export function Skills() {
  return (
    <section id="skills" className="border-b border-border">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <Reveal>
          <h2 className="font-mono text-xs uppercase tracking-widest text-accent">
            Skills
          </h2>
        </Reveal>
        <StaggerGroup className="mt-8 grid gap-6 sm:grid-cols-3">
          {skillGroups.map((group) => (
            <StaggerItem key={group.label}>
              <h3 className="text-sm font-medium text-foreground">
                {group.label}
              </h3>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {group.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-foreground"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
