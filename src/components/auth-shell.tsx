import Image from "next/image";
import Link from "next/link";
import { LoopVideo } from "@/components/site/loop-video";
import { LUX } from "@/lib/lux-theme";
import { SIGN_IN_VISUAL } from "@/lib/site-media";

/** The "choose a new password" page, opened from the reset email, in the same jewellery look as the home page. */
export function AuthShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <main className={`${LUX} grid min-h-dvh bg-pearl lg:grid-cols-[1.05fr_1fr]`}>
      <section className="relative bg-black hidden flex-col items-center justify-center overflow-hidden px-10 text-center text-white lg:flex">
        <Link href="/" aria-label="Vinere Jewellery home" className="relative">
          <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-20 w-auto" />
        </Link>
        <div className="relative mt-10 w-96">
          <LoopVideo src={SIGN_IN_VISUAL.video!} poster={SIGN_IN_VISUAL.image} className="aspect-square w-full object-cover" />
        </div>
        <p className="relative mt-10 font-display text-3xl font-light">
          Lab-grown diamond jewellery, made for the trade.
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
