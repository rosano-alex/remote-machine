import { openSourceProjects } from "@/lib/data";

export function OpenSource() {
  return (
    <section id="open-source" className="border-b border-border">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="font-mono text-xs uppercase tracking-widest text-accent">
          Open Source
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {openSourceProjects.map((project) => (
            <a
              key={project.name}
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent/60"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-base font-medium text-foreground">
                  {project.name}
                </h3>
                <span className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent">
                  &#8599;
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {project.description}
              </p>
              {project.note && (
                <p className="mt-3 text-xs italic text-muted/70">
                  {project.note}
                </p>
              )}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
