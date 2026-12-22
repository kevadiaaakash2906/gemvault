import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LoopVideo } from "@/components/site/loop-video";
import { LUX } from "@/lib/lux-theme";
import { SITE } from "@/lib/site";
import { SIGN_IN_VISUAL } from "@/lib/site-media";

export const metadata: Metadata = { title: "Page not found" };

const button = "inline-flex min-h-12 items-center justify-center px-8 text-[0.7rem] font-medium uppercase tracking-[0.22em] transition-colors";

export default function NotFound() {
  return (
    <main className={`${LUX} flex min-h-dvh flex-col items-center justify-center bg-black px-5 py-12 text-center text-white`}>
      <Link href="/" aria-label={`${SITE.name} home`}>
        <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} priority className="h-14 w-auto" />
      </Link>
      <LoopVideo src={SIGN_IN_VISUAL.video!} poster={SIGN_IN_VISUAL.image} className="mt-8 aspect-square w-60 rounded-full object-cover" />
      <h1 className="mt-6 text-balance font-display text-4xl font-light text-white sm:text-5xl">We could not find that page</h1>
      <p className="mt-3 max-w-sm font-light text-white/75">The link may be old or mistyped.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className={`${button} bg-white text-noir hover:bg-blush`}>Go to the home page</Link>
        {/* Signed-in people go straight to their dashboard or catalogue from here. */}
        <Link href="/login" className={`${button} border border-white/40 text-white hover:border-white hover:bg-white/10`}>My account</Link>
      </div>
    </main>
  );
}
