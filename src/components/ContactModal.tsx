"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { profile } from "@/lib/data";

type Status = "idle" | "submitting" | "success" | "error";

export function ContactModal({
  children,
  triggerClassName,
}: {
  children: ReactNode;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    firstFieldRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  function close() {
    setOpen(false);
    setStatus("idle");
    setErrorMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    setStatus("submitting");
    setErrorMessage(null);
    try {
      const response = await fetch(profile.formEndpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data,
      });
      const result: { success: boolean; message?: string } = await response
        .json()
        .catch(() => ({ success: false }));

      if (response.ok && result.success) {
        setStatus("success");
        form.reset();
      } else {
        setStatus("error");
        setErrorMessage(result.message ?? null);
      }
    } catch {
      setStatus("error");
      setErrorMessage(null);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={triggerClassName}
      >
        {children}
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
            onClick={close}
          >
            <div
              className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <path
                    d="M5 5L15 15M15 5L5 15"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>

              {status === "success" ? (
                <div className="py-6 text-center">
                  <h3 className="text-lg font-medium text-foreground">
                    Message sent
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Thanks for reaching out — I&apos;ll get back to you soon.
                  </p>
                  <button
                    type="button"
                    onClick={close}
                    className="mt-6 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-lg font-medium text-foreground">
                    Get in touch
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    Tell me a bit about what you&apos;re working on.
                  </p>

                  <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
                    <input
                      type="text"
                      name="_gotcha"
                      tabIndex={-1}
                      autoComplete="off"
                      className="hidden"
                    />
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="text-xs text-muted"
                      >
                        Name
                      </label>
                      <input
                        ref={firstFieldRef}
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="text-xs text-muted"
                      >
                        Email
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-message"
                        className="text-xs text-muted"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        name="message"
                        rows={4}
                        required
                        className="mt-1.5 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
                      />
                    </div>

                    {status === "error" && (
                      <p className="text-xs text-red-400">
                        {errorMessage ?? "Something went wrong."} Email me
                        directly at{" "}
                        <a
                          href={`mailto:${profile.email}`}
                          className="underline"
                        >
                          {profile.email}
                        </a>
                        .
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={status === "submitting"}
                      className="w-full rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black transition-opacity disabled:opacity-60"
                    >
                      {status === "submitting" ? "Sending…" : "Send message"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
