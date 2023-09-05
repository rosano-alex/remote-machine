import { profile, services } from "@/lib/data";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion";

export function Services() {
  return (
    <section id="services" className="border-b border-border">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <Reveal>
          <h2 className="font-mono text-xs uppercase tracking-widest text-accent">
            Services
          </h2>
          <p className="mt-4 max-w-xl text-balance text-2xl font-medium text-foreground sm:text-3xl">
            How I can help your team
          </p>
        </Reveal>

        <StaggerGroup className="mt-10 grid gap-4 sm:grid-cols-2">
          {services.map((service, index) => (
            <StaggerItem
              key={service.title}
              className="group rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-accent/60"
            >
              <span className="font-mono text-xs text-muted/70">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-base font-medium text-foreground">
                {service.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {service.description}
              </p>
            </StaggerItem>
          ))}
        </StaggerGroup>

        <Reveal delay={0.7} className="mt-8">
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex items-center gap-1.5 text-sm text-accent transition-colors hover:text-foreground"
          >
            Discuss an engagement
            <span aria-hidden="true">&rarr;</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}
