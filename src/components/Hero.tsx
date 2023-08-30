import Image from "next/image";
import { profile, stats } from "@/lib/data";
import nameImg from "@/app/img/LOGO.png";
import { Counter, Magnetic, Reveal, StaggerGroup, StaggerItem } from "@/components/motion";
import { ContactModal } from "@/components/ContactModal";

export function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-border"
    >
      <div className="aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto flex max-w-5xl flex-col-reverse items-center gap-12 px-6 pb-20 pt-16 md:flex-row md:items-center md:justify-between md:pt-28">
        <StaggerGroup className="flex-1">
          <StaggerItem className="inline-flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              {profile.location}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs text-accent">
              {profile.availability}
            </span>
          </StaggerItem>

          <StaggerItem>
            <h1 className="mt-6">
              <Image
                src={nameImg}
                alt={profile.name}
                priority
                className="h-auto w-[1180px] sm:w-[380px] md:w-[460px]"
              />
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="mt-4 max-w-2xl text-lg text-muted sm:text-xl">
              <span className="text-foreground">{profile.role}</span> &middot;{" "}
              {profile.subrole}
            </p>
          </StaggerItem>

          <StaggerItem>
            <p className="mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted">
              {profile.summary1}
            </p>
          </StaggerItem>
          <StaggerItem>
            <p className="mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted">
              {profile.summary2}
            </p>
          </StaggerItem>
          <StaggerItem>
            <p className="mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted">
              {profile.summary3}
            </p>
          </StaggerItem>

          <StaggerItem className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic>
              <ContactModal triggerClassName="inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black transition-transform">
                Get in touch
              </ContactModal>
            </Magnetic>
            <Magnetic>
              <a
                href={profile.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                GitHub
              </a>
            </Magnetic>
            <Magnetic>
              <a
                href={profile.resumeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                Download Résumé
              </a>
            </Magnetic>
          </StaggerItem>
        </StaggerGroup>

        <Reveal delay={0.15} className="relative shrink-0">
          <div className="absolute inset-0 -z-10 scale-110 rounded-full bg-accent/25 blur-3xl" />
          <Image
            src="/images/avatar.png"
            alt={profile.name}
            width={280}
            height={314}
            priority
            className="h-48 w-auto drop-shadow-[0_8px_30px_rgba(0,0,0,0.4)] sm:h-60 md:h-72"
          />
        </Reveal>
      </div>

      <Reveal delay={0.3} className="border-t border-border/80">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-6 py-8 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="sr-only">{stat.label}</dt>
              <dd className="font-mono text-2xl font-medium text-foreground sm:text-3xl">
                <Counter to={stat.value} suffix={stat.suffix} />
              </dd>
              <p className="mt-1 text-xs leading-snug text-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
