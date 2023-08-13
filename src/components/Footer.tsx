import { profile } from "@/lib/data";

const contacts = [
  { label: "Email", value: profile.email, href: `mailto:${profile.email}` },
  { label: "GitHub", value: "rosano-alex", href: profile.github },
  {
    label: "LinkedIn",
    value: "alex-rosano",
    href: "https://linkedin.com/in/alex-rosano/",
  },
];

export function Footer() {
  return (
    <footer id="contact" className="relative overflow-hidden">
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10" />
      <div className="mx-auto max-w-5xl px-6 py-24 text-center">
        <h2 className="font-mono text-xs uppercase tracking-widest text-accent">
          Contact
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-2xl font-medium text-balance text-foreground sm:text-3xl">
          Always happy to talk about difficult problems and elegant solutions.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {contacts.map((contact) => (
            <a
              key={contact.label}
              href={contact.href}
              target={contact.href.startsWith("http") ? "_blank" : undefined}
              rel={
                contact.href.startsWith("http")
                  ? "noopener noreferrer"
                  : undefined
              }
              className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
            >
              <span className="text-foreground">{contact.label}</span>
              <span className="mx-1.5 text-border">·</span>
              {contact.value}
            </a>
          ))}
        </div>

        <p className="mt-16 text-xs text-muted">
          {profile.name} — {profile.location.split("·")[0].trim()}
        </p>
      </div>
    </footer>
  );
}
