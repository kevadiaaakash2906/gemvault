"use client";

import { useEffect } from "react";

/**
 * Motion for the public home page. Renders nothing; it only adds behaviour:
 * - fades sections in as they scroll into view ([data-reveal] → .is-visible)
 * - marks the page as scrolled so the header can tighten (html[data-scrolled])
 * - follows the pointer for the gold spotlight ([data-spotlight]) and the card tilt ([data-tilt])
 * Content is fully visible without scripts, and nothing moves for people who ask for reduced motion.
 */
export function SiteMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const cleanups: (() => void)[] = [];

    const onScroll = () => root.toggleAttribute("data-scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanups.push(() => {
      window.removeEventListener("scroll", onScroll);
      root.removeAttribute("data-scrolled");
    });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && "IntersectionObserver" in window) {
      root.dataset.motion = "on";
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              e.target.classList.add("is-visible");
              io.unobserve(e.target);
            }
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
      );
      document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
      cleanups.push(() => {
        io.disconnect();
        delete root.dataset.motion;
      });
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!reduce && finePointer) {
      const track = (el: HTMLElement, onMove: (x: number, y: number, r: DOMRect) => void, onLeave?: () => void) => {
        let frame = 0;
        const move = (ev: PointerEvent) => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            const r = el.getBoundingClientRect();
            onMove(ev.clientX - r.left, ev.clientY - r.top, r);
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
            el.style.setProperty("--rx", `${(-py * 7).toFixed(2)}deg`);
            el.style.setProperty("--ry", `${(px * 9).toFixed(2)}deg`);
            el.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
            el.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
          },
          () => {
            el.style.setProperty("--rx", "0deg");
            el.style.setProperty("--ry", "0deg");
          },
        ),
      );
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
