"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { ForgotForm } from "@/app/forgot-password/forgot-form";
import { LoginForm } from "@/app/login/login-form";
import { RegisterForm } from "@/app/register/register-form";
import { Notice } from "@/components/ui";

type View = "login" | "register" | "forgot";
const VIEW_OF: Record<string, View> = { "/login": "login", "/register": "register", "/forgot-password": "forgot" };
const TABS = [["login", "Sign in"], ["register", "Request access"]] as const;
const CLOSE_MS = 360; // same as the closing transition of .auth-panel in globals.css
const link = "font-medium text-gold-deep underline underline-offset-4";

/** Points the panel at the place it grows from. A link inside a menu that has since closed gives way to the account icon. */
function aim(box: HTMLElement, trigger: Element | null) {
  const seen = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && !el.closest(".mega, details:not([open])");
  };
  const from = [trigger, ...document.querySelectorAll('header a[href^="/login"]')].find((el) => el?.isConnected && seen(el));
  if (!from) return box.style.removeProperty("transform-origin");
  const r = ((from.closest("header") && from.querySelector("svg")) || from).getBoundingClientRect();
  box.style.transformOrigin = `${r.left + r.width / 2 - box.offsetLeft}px ${r.top + r.height / 2 - box.offsetTop}px`;
}

/**
 * Sign in, request access and forgot password, in a panel that grows out of the account icon (or the link that was tapped)
 * on the home page and the catalogue preview, and shrinks back into it.
 * It catches clicks on links to those addresses, so the links stay ordinary links. The addresses themselves
 * send people to "/?open=login" and so on, which opens the panel here.
 */
export function AuthPanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const trigger = useRef<Element | null>(null); // what was tapped to open it
  const inHistory = useRef(false); // the open panel is a step in the browser history, so the back button closes it
  const [view, setView] = useState<View | null>(null);
  const [about, setAbout] = useState<string | null>(null); // the piece they tapped, for the request form
  const [expired, setExpired] = useState(false);

  /** `piece` is left out when switching tabs, so the form keeps the piece it was opened with. */
  function show(next: View, piece?: string | null) {
    const d = dialog.current!;
    const box = panel.current!;
    clearTimeout(closing.current);
    const from = d.open ? box.offsetHeight : 0;
    flushSync(() => {
      setView(next);
      if (piece !== undefined) setAbout(piece?.trim().slice(0, 80) || null);
    });
    if (d.open) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduce && from !== box.offsetHeight) box.animate({ height: [`${from}px`, `${box.offsetHeight}px`] }, { duration: 250, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    } else {
      // Menus that were used to get here would stay open behind the panel.
      document.querySelectorAll("header details[open]").forEach((m) => m.removeAttribute("open"));
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.closest(".mega")) active.blur();
      d.style.setProperty("--top", `${Math.max(0, document.querySelector("header")?.getBoundingClientRect().bottom ?? 0)}px`);
      const root = document.documentElement;
      root.style.setProperty("--scrollbar", `${window.innerWidth - root.clientWidth}px`);
      d.showModal();
      window.history.pushState(null, "", location.href);
      inHistory.current = true;
      aim(box, trigger.current);
      void d.offsetWidth; // paint the closed state first, so opening is animated
    }
    d.dataset.open = "";
    // On a phone this would throw up the keyboard at once, so there the person taps the field.
    if (window.matchMedia("(pointer: fine)").matches) box.querySelector("input")?.focus();
    else box.focus();
  }

  function hide() {
    if (inHistory.current) {
      inHistory.current = false;
      window.history.back(); // take our step out again
    }
    if (dialog.current?.open) aim(panel.current!, trigger.current);
    delete dialog.current?.dataset.open;
    clearTimeout(closing.current);
    closing.current = setTimeout(() => dialog.current?.close(), CLOSE_MS);
  }

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      const next = a && a.origin === location.origin ? VIEW_OF[a.pathname] : undefined;
      if (!next) return;
      e.preventDefault();
      // Already signed in: /login goes straight to the dashboard, or a buyer's catalogue. A full page load, so that an expired sign-in comes back here and opens the panel.
      if (next !== "forgot" && /(^|; )sb-[^=]*-auth-token/.test(document.cookie)) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        location.assign("/login");
      } else {
        if (!dialog.current?.open) trigger.current = a;
        show(next, new URLSearchParams(a!.search).get("for"));
      }
    };
    document.addEventListener("click", onClick, true);
    const onBack = () => {
      if (!inHistory.current) return;
      inHistory.current = false;
      hide();
    };
    window.addEventListener("popstate", onBack);

    const params = new URLSearchParams(location.search);
    const asked = VIEW_OF[`/${params.get("open")}`];
    const frame = requestAnimationFrame(() => {
      if (!asked) return;
      window.history.replaceState(null, "", "/");
      setExpired(params.has("expired"));
      show(asked, params.get("for"));
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(closing.current);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onBack);
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={view === "register" ? "Request access" : view === "forgot" ? "Reset your password" : "Sign in"}
      className="auth-panel"
      onCancel={(e) => { e.preventDefault(); hide(); }}
      onClose={() => { delete dialog.current?.dataset.open; setView(null); setAbout(null); setExpired(false); }}
      onPointerDown={(e) => { if (!panel.current?.contains(e.target as Node)) hide(); }}
    >
      <div className="mx-auto flex max-w-7xl justify-end px-3 sm:px-6">
        <div ref={panel} tabIndex={-1} className="auth-panel-box w-full max-w-md overflow-y-auto border border-noir/10 bg-white text-noir shadow-2xl outline-none">
          <div className="flex items-stretch border-b border-noir/10 pl-3">
            {TABS.map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => view !== v && show(v)}
                className="min-h-14 border-b-2 border-transparent px-3 text-xs font-medium uppercase tracking-[0.18em] text-mauve transition-colors hover:text-noir aria-pressed:border-noir aria-pressed:text-noir"
              >
                {label}
              </button>
            ))}
            <button type="button" onClick={hide} aria-label="Close" className="ml-auto flex w-14 items-center justify-center hover:text-rose-deep">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div key={view} className="fade-in p-6">
            {view === "login" && (
              <>
                {about && <p className="mb-5 border-l-2 border-rose-deep bg-blush px-4 py-3 text-sm">Sign in to see the price of <strong className="font-medium">{about}</strong>. New here? Choose Request access.</p>}
                <LoginForm />
                <p className="mt-5 text-sm"><a href="/forgot-password" className={link}>Forgot your password?</a></p>
              </>
            )}
            {view === "register" && (
              <>
                <p className="mb-5 text-sm text-mauve">Create an account to see our available designs. We review every request before access is given.</p>
                {about && <p className="mb-5 border-l-2 border-rose-deep bg-blush px-4 py-3 text-sm">You asked about <strong className="font-medium">{about}</strong>. We will see this with your request.</p>}
                <RegisterForm interest={about} />
              </>
            )}
            {view === "forgot" && (
              <>
                {expired && <div className="mb-5"><Notice tone="error">That link has expired or was already used. Request a new one below.</Notice></div>}
                <h2 className="font-display text-2xl font-medium">Reset your password</h2>
                <p className="mb-5 mt-1 text-sm text-mauve">Enter your email and we will send you a link to choose a new password.</p>
                <ForgotForm />
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
