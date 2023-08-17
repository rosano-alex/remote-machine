import { apps } from "@/lib/data";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion";

export function Apps() {
  return (
    <section id="apps" className="border-b border-border">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <Reveal>
          <h2 className="font-mono text-xs uppercase tracking-widest text-accent">
            Apps in Stores
          </h2>
        </Reveal>
        <StaggerGroup className="mt-8 grid gap-4 sm:grid-cols-3">
          {apps.map((app) => (
            <StaggerItem
              key={app.name}
              className="rounded-2xl border border-border bg-surface p-5 transition-all hover:-translate-y-1 hover:border-accent/60"
            >
              <h3 className="text-base font-medium text-foreground">
                {app.name}
              </h3>
              <p className="mt-1 font-mono text-xs text-accent">
                {app.stack}
              </p>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {app.platforms.map((platform) => (
                  <li
                    key={platform}
                    className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] text-muted"
                  >
                    {platform}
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
