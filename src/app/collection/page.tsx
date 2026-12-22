import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, LockKeyhole, MessageCircle, User } from "lucide-react";
import { AuthPanel } from "@/components/site/auth-panel";
import { SiteMotion } from "@/components/site/site-motion";
import { LUX } from "@/lib/lux-theme";
import { lockedPhotos, photoOf, PREVIEW, type PreviewPiece } from "@/lib/preview-catalogue";
import { instagramLink, SITE, whatsappLink } from "@/lib/site";

const description = "A first look at our lab-grown diamond rings, earrings, necklaces and bracelets. Sign in to see the full catalogue, live stock and trade prices.";
export const metadata: Metadata = {
  title: { absolute: `Catalogue | ${SITE.name}` },
  description,
  robots: { index: true, follow: true },
  openGraph: { type: "website", siteName: SITE.name, title: `Catalogue | ${SITE.name}`, description },
};

const caps = "text-[0.7rem] font-medium uppercase tracking-[0.18em]";
const grid = "grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4";

/** The catalogue for visitors: a few pieces of each type, then a fade into the locked rest. Signed-in people never see it (see proxy.ts). */
export default function CollectionPage() {
  return (
    <div className={`${LUX} min-h-dvh overflow-x-clip bg-white text-noir`}>
      <SiteMotion />
      <AuthPanel />
      <header className="sticky top-0 z-40 border-b border-noir/10 bg-white/95 backdrop-blur">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 pt-3 sm:px-6">
          <Link href="/" className={`flex min-h-11 items-center gap-2 hover:text-rose-deep ${caps}`} aria-label="Back to the home page">
            <ArrowLeft className="size-5" aria-hidden /><span className="hidden sm:inline">Home</span>
          </Link>
          <Link href="/" aria-label={`${SITE.name} home`}>
            <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} priority className="h-10 w-auto brightness-0 sm:h-12" />
          </Link>
          <div className="flex items-center justify-end gap-1">
            <Link href="/login" className={`flex min-h-11 min-w-11 items-center justify-end gap-2 sm:px-3 hover:text-rose-deep ${caps}`} aria-label="Sign in">
              <User className="size-5" aria-hidden /><span className="hidden sm:inline">Sign in</span>
            </Link>
            <Link href="/register" className={`hidden min-h-11 items-center bg-noir px-5 text-white hover:bg-rose-deep md:inline-flex ${caps}`}>Request access</Link>
          </div>
        </div>
        <nav aria-label="Jewellery types" className="rail mx-auto flex max-w-7xl justify-start overflow-x-auto px-2 sm:justify-center">
          {PREVIEW.map((t) => <a key={t.id} href={`#${t.id}`} className={`flex min-h-11 shrink-0 items-center px-3 text-mauve transition-colors hover:text-noir max-sm:grow max-sm:justify-center max-sm:px-1 max-sm:tracking-[0.1em] ${caps}`}>{t.title}</a>)}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-5 pb-20 pt-12 sm:px-6 sm:pt-16">
        <h1 className="font-display text-5xl font-light leading-tight sm:text-6xl">The catalogue</h1>
        <p className="mt-4 max-w-xl font-light text-mauve sm:text-lg">
          A few pieces of each type, all set with lab-grown diamonds. Sign in to see the full catalogue, live stock and trade prices.
        </p>
        {PREVIEW.map((t) => (
          <section key={t.id} id={t.id} aria-labelledby={`${t.id}-title`} className="scroll-mt-32 pt-16">
            <h2 id={`${t.id}-title`} className="font-display text-4xl font-light sm:text-5xl">{t.title}</h2>
            <ul className={`mt-8 ${grid}`}>
              {t.pieces.map((p, i) => <Piece key={p.style} p={p} delay={i * 80} />)}
            </ul>
            <Locked type={t.id} title={t.title} />
          </section>
        ))}
      </main>

      <footer className="bg-noir px-5 py-10 text-center text-sm font-light text-white/75">
        <p>All our diamonds are lab-grown. Weights are from our printed catalogue; a piece shown here may not be in stock.</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-white">
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          {instagramLink && <a href={instagramLink} target="_blank" rel="noopener noreferrer">Instagram: @{SITE.instagram}</a>}
        </p>
      </footer>
    </div>
  );
}

function Piece({ p, delay }: { p: PreviewPiece; delay: number }) {
  const wa = whatsappLink(`Hello, I would like a quote for ${p.name} (${p.style}).`);
  return (
    <li data-reveal="fade" style={{ "--d": `${delay}ms` } as CSSProperties} className="flex flex-col">
      <div className="overflow-hidden bg-black">
        <Image src={photoOf(p)} alt={`${p.name}, ${p.metal}`} width={800} height={800} sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-square w-full object-cover transition-transform duration-700 hover:scale-105" />
      </div>
      <p className="mt-4 text-xs text-rose-deep">Lab-grown · {p.style}</p>
      <h3 className="mt-1 font-display text-xl font-medium leading-snug">{p.name}</h3>
      <p className="mt-1 text-sm font-light text-mauve">{p.carats} ct · {p.metal}</p>
      <div className="mt-auto pt-4">
        <Link href={`/login?for=${encodeURIComponent(`${p.name} (${p.style})`)}`} className="flex min-h-11 items-center justify-center gap-2 border border-noir px-2 text-sm font-medium transition-colors hover:bg-noir hover:text-white">
          Sign in for price <ArrowRight className="size-4 max-sm:hidden" aria-hidden />
        </Link>
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-1 flex min-h-11 items-center justify-center gap-2 text-sm hover:text-rose-deep"><MessageCircle className="size-4" aria-hidden />Quote this design</a>}
      </div>
    </li>
  );
}

/** The next pieces start clear and, going down, blur and fade away under the lock. */
function Locked({ type, title }: { type: string; title: string }) {
  return (
    <div className="relative mt-10">
      <ul aria-hidden className={`locked-fade gap-y-4 ${grid}`}>
        {lockedPhotos(type).map((src) => (
          <li key={src} className="overflow-hidden bg-black">
            <Image src={src} alt="" width={240} height={240} sizes="240px" className="aspect-square w-full object-cover" />
          </li>
        ))}
      </ul>
      <div className="locked-blur" aria-hidden />
      <div className="locked-blur locked-blur-more" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-4 pb-2 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-noir text-white"><LockKeyhole className="size-5" aria-hidden /></span>
        <p className="mt-3 font-display text-2xl font-medium sm:text-3xl">Sign in to see all {title.toLowerCase()}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/login" className={`inline-flex min-h-11 items-center bg-noir px-6 text-white transition-colors hover:bg-rose-deep ${caps}`}>Sign in</Link>
          <Link href={`/register?for=${encodeURIComponent(title)}`} className={`inline-flex min-h-11 items-center border border-noir bg-white px-6 transition-colors hover:bg-noir hover:text-white ${caps}`}>Request access</Link>
        </div>
      </div>
    </div>
  );
}
