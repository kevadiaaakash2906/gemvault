"use client";

import { useEffect } from "react";

const STAR = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" d="M12 0C12.9 7.6 16.4 11.1 24 12 16.4 12.9 12.9 16.4 12 24 11.1 16.4 7.6 12.9 0 12 7.6 11.1 11.1 7.6 12 0Z"/></svg>';
const TRAIL_COLOURS = ["#ffffff", "#f0cfc2", "#f6d98f", "#e6a990"];

/**
 * Motion for the public home page. Renders nothing; it only adds behaviour:
 * - fades and zooms sections in the first time they scroll into view ([data-reveal] → .is-visible)
 * - marks the page as scrolled so the header turns solid (html[data-scrolled])
 * - moves [data-parallax] pieces at a different speed from the page
 * - follows the pointer for the soft spotlight ([data-spotlight]), the card tilt ([data-tilt])
 *   and a trail of small sparkles ([data-sparkle-trail])
 * Content is fully visible without scripts, and nothing moves for people who ask for reduced motion.
 */
export function SiteMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const cleanups: (() => void)[] = [];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const parallax = reduce ? [] : Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]"));
    let scrollFrame = 0;
    const onScroll = () => {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => {
        root.toggleAttribute("data-scrolled", window.scrollY > 24);
        const mid = window.innerHeight / 2;
        for (const el of parallax) {
          const r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > window.innerHeight + 200) continue;
          const speed = Number(el.dataset.parallax) || 0.12;
          el.style.setProperty("--py", `${((r.top + r.height / 2 - mid) * -speed).toFixed(1)}px`);
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    cleanups.push(() => {
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.removeAttribute("data-scrolled");
    });

    if (!reduce && "IntersectionObserver" in window) {
      root.dataset.motion = "on";
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
      );
      document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
      cleanups.push(() => {
        io.disconnect();
        delete root.dataset.motion;
      });
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!reduce && finePointer) {
      const track = (el: HTMLElement, onMove: (x: number, y: number, r: DOMRect, ev: PointerEvent) => void, onLeave?: () => void) => {
        let frame = 0;
        const move = (ev: PointerEvent) => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            const r = el.getBoundingClientRect();
            onMove(ev.clientX - r.left, ev.clientY - r.top, r, ev);
          });
        };
        const leave = () => {
          cancelAnimationFrame(frame);
          onLeave?.();
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          cancelAnimationFrame(frame);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        });
      };

      document.querySelectorAll<HTMLElement>("[data-spotlight]").forEach((el) =>
        track(el, (x, y) => {
          el.style.setProperty("--mx", `${x}px`);
          el.style.setProperty("--my", `${y}px`);
        }),
      );

      document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) =>
        track(
          el,
          (x, y, r) => {
            const px = x / r.width - 0.5;
            const py = y / r.height - 0.5;
            el.style.setProperty("--rx", `${(-py * 8).toFixed(2)}deg`);
            el.style.setProperty("--ry", `${(px * 10).toFixed(2)}deg`);
            el.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
            el.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
          },
          () => {
            el.style.setProperty("--rx", "0deg");
            el.style.setProperty("--ry", "0deg");
          },
        ),
      );

      const live = new Set<HTMLElement>();
      let last = 0;
      let n = 0;
      document.querySelectorAll<HTMLElement>("[data-sparkle-trail]").forEach((el) =>
        track(el, (_x, _y, _r, ev) => {
          const now = performance.now();
          if (now - last < 45 || live.size > 24) return;
          last = now;
          const s = document.createElement("span");
          s.className = "trail-star";
          s.setAttribute("aria-hidden", "true");
          s.innerHTML = STAR;
          s.style.left = `${ev.clientX}px`;
          s.style.top = `${ev.clientY}px`;
          s.style.color = TRAIL_COLOURS[n++ % TRAIL_COLOURS.length];
          s.style.setProperty("--s", `${6 + Math.random() * 9}px`);
          s.style.setProperty("--dx", `${(Math.random() - 0.5) * 40}px`);
          s.addEventListener("animationend", () => {
            live.delete(s);
            s.remove();
          });
          live.add(s);
          document.body.appendChild(s);
        }),
      );
      cleanups.push(() => {
        live.forEach((s) => s.remove());
        live.clear();
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
