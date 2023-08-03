import Image from "next/image";
import { profile } from "@/lib/data";
import nameImg from "@/app/img/Name.png";

export function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-border"
    >
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10" />
      <div className="mx-auto flex max-w-5xl flex-col-reverse items-center gap-12 px-6 pb-24 pt-16 md:flex-row md:items-center md:justify-between md:pt-28">
        <div>
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            {profile.location}
          </div>

          <h1 className="animate-fade-up mt-6" style={{ animationDelay: "60ms" }}>
            <Image
              src={nameImg}
              alt={profile.name}
              priority
              className="h-auto w-[280px] sm:w-[380px] md:w-[460px]"
            />
          </h1>

          <p
            className="animate-fade-up mt-4 max-w-2xl text-lg text-muted sm:text-xl"
            style={{ animationDelay: "120ms" }}
          >
            <span className="text-foreground">{profile.role}</span> &middot;{" "}
            {profile.subrole}
          </p>

          <p
            className="animate-fade-up mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted"
            style={{ animationDelay: "280ms" }}
          >
            {profile.summary1}
          </p>
          <p
            className="animate-fade-up mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted"
            style={{ animationDelay: "390ms" }}
          >
            {profile.summary2}
          </p>
          <p
            className="animate-fade-up mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted"
            style={{ animationDelay: "460ms" }}
          >
            {profile.summary3}
          </p>

          <div
            className="animate-fade-up mt-9 flex flex-wrap items-center gap-3"
            style={{ animationDelay: "540ms" }}
          >
            <a
              href={`mailto:${profile.email}`}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black transition-transform hover:scale-[1.03]"
            >
              Get in touch
            </a>
            <a
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              GitHub
            </a>
            <a
              href={profile.resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              Download Résumé
            </a>
          </div>
        </div>

        <div
          className="animate-fade-up relative shrink-0"
          style={{ animationDelay: "80ms" }}
        >
          <div className="absolute inset-0 -z-10 scale-110 rounded-full bg-accent/25 blur-3xl" />
          <Image
            src="/images/avatar.png"
            alt={profile.name}
            width={280}
            height={314}
            priority
            className="h-48 w-auto drop-shadow-[0_8px_30px_rgba(0,0,0,0.4)] sm:h-60 md:h-72"
          />
        </div>
      </div>
    </section>
  );
}
