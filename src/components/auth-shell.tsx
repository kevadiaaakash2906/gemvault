import Image from "next/image";
import Link from "next/link";
import { LoopVideo } from "@/components/site/loop-video";
import { Sparkles } from "@/components/site/sparkles";
import { LUX } from "@/lib/lux-theme";
import { SIGN_IN_VISUAL } from "@/lib/site-media";

/** The "choose a new password" page, opened from the reset email, in the same jewellery look as the home page. */
export function AuthShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <main className={`${LUX} grid min-h-dvh bg-pearl lg:grid-cols-[1.05fr_1fr]`}>
      <section className="hero-bg-rose relative hidden flex-col items-center justify-center overflow-hidden px-10 text-center text-white lg:flex">
        <Sparkles className="text-white/80" />
        <Link href="/" aria-label="Vinere Jewellery home" className="relative">
          <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-20 w-auto" />
        </Link>
        <div className="relative mt-10 w-72">
          <div className="halo pointer-events-none absolute inset-[-15%] rounded-full" aria-hidden />
          <LoopVideo src={SIGN_IN_VISUAL.video!} poster={SIGN_IN_VISUAL.image} className="relative aspect-square w-full rounded-full object-cover shadow-[0_30px_60px_rgba(0,0,0,0.5)] ring-1 ring-rose-soft/40" />
        </div>
        <p className="relative mt-10 font-display text-3xl font-light">
          Lab-grown diamond jewellery, <em className="rose-text">made for the trade.</em>
        </p>
      </section>
      <div className="flex flex-col">
        <header className="lux-bar flex justify-center px-5 py-4 lg:hidden">
          <Link href="/" aria-label="Vinere Jewellery home">
            <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-12 w-auto" />
          </Link>
        </header>
        <section className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="rise w-full max-w-sm">
            <h1 className="font-display text-4xl font-light text-forest">{title}</h1>
            {intro && <p className="mt-2 font-light text-ink-soft">{intro}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
