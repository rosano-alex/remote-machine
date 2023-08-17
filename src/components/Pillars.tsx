import { pillars } from "@/lib/data";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion";

export function Pillars() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <Reveal>
          <h2 className="font-mono text-xs uppercase tracking-widest text-accent">
            Engineering Pillars
          </h2>
        </Reveal>
        <StaggerGroup className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3">
          {pillars.map((pillar) => (
            <StaggerItem
              key={pillar.title}
              className="bg-surface p-6 transition-colors hover:bg-surface-2"
            >
              <h3 className="text-base font-medium text-foreground">
                {pillar.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {pillar.description}
              </p>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
