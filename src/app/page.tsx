import { Fragment, type CSSProperties } from "react";
import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Gem, Layers, Mail, MapPin, MessageCircle, Phone, Search, ShieldCheck, Sparkles as SparkleIcon, Truck } from "lucide-react";
import { HeroSlides } from "@/components/site/hero-slides";
import { BigDiamond, Jewel, type JewelKind, type Metal } from "@/components/site/jewels";
import { ShapeExplorer } from "@/components/site/shape-explorer";
import { SiteMotion } from "@/components/site/site-motion";
import { Sparkles } from "@/components/site/sparkles";
import { SITE, whatsappLink } from "@/lib/site";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500", "600"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const sans = Jost({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} | ${SITE.tagline}` },
  description: "Diamond jewellery for retailers and wholesale buyers. Request trade access to browse our live stock, with shapes, carat weights and prices.",
  robots: { index: true, follow: true },
};

const NAV = [
  { href: "#collections", label: "Collections" },
  { href: "#bridal", label: "Bridal" },
  { href: "#why", label: "Why Vinere" },
  { href: "#how", label: "How to buy" },
  { href: "#faq", label: "FAQ" },
  { href: "#contact", label: "Contact" },
];

const COLLECTIONS: { name: string; text: string; kind: JewelKind; metal: Metal; tile: string }[] = [
  { name: "Rings", text: "Solitaires, halos, bands and cocktail rings.", kind: "ring", metal: "gold", tile: "from-[#fbe9e3] to-[#f3d3c8]" },
  { name: "Earrings", text: "Studs, hoops, drops and huggies.", kind: "earrings", metal: "rose", tile: "from-[#f7efe2] to-[#ecdcc0]" },
  { name: "Pendants", text: "Solitaire, cluster and fancy-shape pendants.", kind: "pendant", metal: "rose", tile: "from-[#f3e8f2] to-[#e3d0e4]" },
  { name: "Bracelets", text: "Tennis, bangle and chain bracelets.", kind: "bracelet", metal: "gold", tile: "from-[#e9f0f6] to-[#d2e0ec]" },
  { name: "Necklaces", text: "Riviera, station and statement necklaces.", kind: "necklace", metal: "white", tile: "from-[#eef2ec] to-[#d9e4d6]" },
  { name: "Bridal", text: "Engagement rings and matching wedding bands.", kind: "bridal", metal: "gold", tile: "from-[#fdf3e7] to-[#f5dfc6]" },
];

const WORDS = ["Rings", "Earrings", "Pendants", "Bracelets", "Necklaces", "Bridal", "Solitaires", "Tennis", "Halos", "Studs"];
const TRUST = ["Natural diamonds", "Hallmarked gold", "Live stock catalogue", "Insured delivery", "Certificates on request", "Made to order"];

const WHY = [
  { icon: Search, title: "Live stock, not a brochure", text: "Our buyer catalogue shows what is in stock today, updated as pieces are made and sold." },
  { icon: Layers, title: "Every detail up front", text: "Filter by diamond shape, carat range, gross and net metal weight, and colour, before you ask." },
  { icon: BadgeCheck, title: "Quality you can check", text: "Diamonds and gold are checked before dispatch, and certificates are available on request." },
  { icon: SparkleIcon, title: "Made to order", text: "Like a design but need a different size, metal or diamond? We can make it for you." },
  { icon: ShieldCheck, title: "Trade terms", text: "Memo and invoicing for approved buyers, with clear records of every piece and payment." },
  { icon: Truck, title: "Insured delivery", text: "Pieces are packed carefully and shipped insured, or ready for collection from our office." },
];

const STEPS = [
  { title: "Request access", text: "Tell us your company name and email. It takes a minute." },
  { title: "We approve you", text: "We review every request so our catalogue stays with the trade." },
  { title: "Browse live stock", text: "Sign in to see available designs, specifications and prices." },
  { title: "Confirm and order", text: "Message us the pieces you like. We confirm, invoice and ship." },
];

const FAQ = [
  { q: "Who can buy from Vinere?", a: "We sell to jewellery retailers, wholesalers and trade buyers. Request access with your company name and we will review it." },
  { q: "Why do I need to be approved to see the catalogue?", a: "Our catalogue shows trade prices and live stock, so we share it only with verified buyers." },
  { q: "Is the stock in the catalogue really available?", a: "The catalogue reflects our current stock. Pieces sell every day, so please confirm availability with us before you order." },
  { q: "Can you make a design in a different size or metal?", a: "Yes. Send us the design and the changes you need, and we will give you a price and a delivery time." },
  { q: "Do you provide diamond certificates?", a: "Certificates are available on request for eligible stones. Ask us about the piece you are interested in." },
  { q: "How do payment and delivery work?", a: "Once you confirm your order we send an invoice. Approved buyers can also take pieces on memo. Delivery is insured, or you can collect from our office." },
];

/** Delay for a staggered animation, in milliseconds. */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const fonts = {
  "--font-display": "var(--font-cormorant), Georgia, serif",
  "--font-sans": "var(--font-jost), system-ui, sans-serif",
} as CSSProperties;

export default function Home() {
  const wa = whatsappLink();
  return (
    <div className={`${display.variable} ${sans.variable} overflow-x-clip bg-pearl font-sans text-noir`} style={fonts}>
      <SiteMotion />
      <div className="scroll-progress" aria-hidden />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-white focus:px-5 focus:py-2">Skip to content</a>

      {/* Header: clear over the slideshow, solid once the page scrolls */}
      <header className="site-header fixed inset-x-0 top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <Link href="/" aria-label={`${SITE.name} home`}>
            <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} priority className="site-logo h-11 w-auto" />
          </Link>
          <nav aria-label="Main" className="hidden items-center lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="nav-link px-3 py-2 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-white/85 hover:text-white">{n.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden px-3 py-2 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-rose-soft hover:text-white sm:inline-flex">Sign in</Link>
            <Link href="/register" className="btn-lux shine min-h-11 bg-white px-5 text-noir hover:bg-blush">Request access</Link>
            <details className="group relative lg:hidden">
              <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-full text-white hover:bg-white/10 [&::-webkit-details-marker]:hidden" aria-label="Menu">
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M4 8h16M4 16h16" /></svg>
              </summary>
              <div className="pop-in absolute right-0 mt-3 w-60 rounded-2xl border border-white/10 bg-noir/95 p-2 shadow-2xl backdrop-blur">
                {NAV.map((n) => (
                  <a key={n.href} href={n.href} className="block rounded-xl px-4 py-3 text-sm uppercase tracking-[0.18em] text-white/90 hover:bg-white/10">{n.label}</a>
                ))}
                <Link href="/login" className="block rounded-xl px-4 py-3 text-sm uppercase tracking-[0.18em] text-rose-soft hover:bg-white/10 sm:hidden">Sign in</Link>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main id="main">
        <HeroSlides />

        {/* Two strips of words moving in opposite directions */}
        <section aria-label="What we make" className="overflow-hidden border-b border-rose-soft/60 bg-blush py-6">
          <div className="marquee-wrap">
            <div className="marquee">
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex shrink-0 items-center gap-8 pr-8 font-display text-3xl font-light italic text-rose-deep sm:text-4xl" aria-hidden={copy === 1 ? true : undefined}>
                  {WORDS.map((w) => (
                    <li key={w} className="flex items-center gap-8 whitespace-nowrap">{w}<Gem className="size-4 shrink-0 text-rose" aria-hidden /></li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
          <div className="marquee-wrap mt-3">
            <div className="marquee marquee-rev">
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex shrink-0 items-center gap-8 pr-8 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-mauve" aria-hidden={copy === 1 ? true : undefined}>
                  {TRUST.map((t) => (
                    <li key={t} className="flex items-center gap-8 whitespace-nowrap">{t}<span className="size-1 rounded-full bg-rose" aria-hidden /></li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>

        {/* Collections */}
        <section id="collections" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <SectionHead eyebrow="Collections" title="Designs for every counter" text="From everyday diamond studs to bridal statement pieces. Approved buyers see each design with its live stock and specifications." center />
            <div className="mt-14 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
              {COLLECTIONS.map((c, i) => (
                <div key={c.name} data-reveal="zoom" style={d((i % 3) * 120)}>
                  <Link href="/register" data-tilt className="tilt group relative block h-full overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_-30px_rgba(58,20,38,0.35)] hover:shadow-[0_34px_70px_-30px_rgba(58,20,38,0.55)]">
                    <span className="glare" aria-hidden />
                    <div className={`relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br ${c.tile}`}>
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.9),transparent_60%)]" aria-hidden />
                      <Jewel kind={c.kind} metal={c.metal} className="zoom-art relative w-[78%]" />
                    </div>
                    <div className="p-4 sm:p-6">
                      <h3 className="font-display text-2xl font-medium sm:text-3xl">{c.name}</h3>
                      <p className="mt-1 text-sm font-light text-mauve sm:text-base">{c.text}</p>
                      <span className="card-more mt-3 inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-rose-deep">
                        View stock <ArrowRight className="size-3.5" aria-hidden />
                      </span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bridal feature */}
        <section id="bridal" data-spotlight data-sparkle-trail className="relative scroll-mt-20 overflow-hidden bg-[linear-gradient(135deg,#3a1426,#1c0b14_60%,#2d1020)] text-white">
          <div className="spotlight" aria-hidden />
          <Sparkles className="text-rose-soft" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
            <div data-reveal="left" className="relative mx-auto w-full max-w-md">
              <div className="halo pointer-events-none absolute inset-[-10%] rounded-full" aria-hidden />
              <div data-parallax="0.12">
                <div className="float"><Jewel kind="bridal" metal="rose" className="w-full drop-shadow-[0_30px_50px_rgba(0,0,0,0.5)]" /></div>
              </div>
            </div>
            <div data-reveal="right" style={d(150)}>
              <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-soft">The bridal edit</p>
              <h2 className="mt-4 font-display text-4xl font-light leading-tight sm:text-5xl lg:text-6xl">
                For the moment they <em className="rose-text">say yes.</em>
              </h2>
              <p className="mt-6 max-w-lg font-light text-white/80 sm:text-lg">
                Engagement rings in every shape, with matching wedding bands in yellow, white and rose gold. Ask us for sets made to your customer&apos;s size and stone.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/register" className="btn-lux shine bg-rose-soft text-noir hover:bg-white">See bridal stock <ArrowRight className="size-4" aria-hidden /></Link>
              </div>
            </div>
          </div>
        </section>

        {/* Shapes */}
        <section className="bg-champagne py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <SectionHead eyebrow="Diamond shapes" title="Search by the shape your customer wants" text="Tap a shape to see what it is best for." center />
            <div data-reveal="zoom-out" style={d(150)}><ShapeExplorer /></div>
          </div>
        </section>

        {/* Why */}
        <section id="why" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <SectionHead eyebrow="Why Vinere" title="Buying made simple for the trade" text="We built our buyer catalogue so you can find the right piece quickly, with no back-and-forth over basic details." center />
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {WHY.map(({ icon: Icon, title, text }, i) => (
                <div key={title} data-reveal style={d((i % 3) * 120)} className="group rounded-3xl border border-rose-soft/70 bg-white p-6 transition-all duration-500 hover:-translate-y-2 hover:border-rose hover:shadow-[0_30px_60px_-34px_rgba(154,90,71,0.6)] sm:p-7">
                  <span className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-rose-soft to-blush text-rose-deep transition-transform duration-700 group-hover:rotate-[360deg] group-hover:scale-110"><Icon className="size-6" aria-hidden /></span>
                  <h3 className="mt-5 font-display text-2xl font-medium">{title}</h3>
                  <p className="mt-2 font-light text-mauve">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Craft */}
        <section data-sparkle-trail className="relative overflow-hidden bg-noir text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(196,132,111,0.3),transparent_55%)]" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
            <div data-reveal="zoom" className="relative mx-auto aspect-square w-full max-w-md">
              <Sparkles className="text-white/80" />
              <div data-parallax="0.08" className="size-full">
                <div className="spin-slow size-full"><BigDiamond className="size-full drop-shadow-[0_0_40px_rgba(240,207,194,0.35)]" /></div>
              </div>
            </div>
            <div data-reveal="right" style={d(150)}>
              <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-soft">Our craft</p>
              <h2 className="mt-4 font-display text-4xl font-light leading-tight sm:text-5xl">Every piece checked <em className="rose-text">by hand</em> before it reaches you</h2>
              <p className="mt-6 font-light text-white/80 sm:text-lg">
                Each design is made by experienced craftsmen and set with carefully matched diamonds. Before a piece goes into stock we check the setting, the finish and the weights, so the details you see in the catalogue match the piece in your hand.
              </p>
              <ul className="mt-8 space-y-4">
                {["Diamonds matched for colour and clarity across a piece", "Gross, net and diamond weights recorded for every item", "Polishing and setting inspected before dispatch"].map((t, i) => (
                  <li key={t} data-reveal="left" style={d(300 + i * 150)} className="flex gap-3 font-light"><BadgeCheck className="mt-0.5 size-5 shrink-0 text-rose-soft" aria-hidden /><span>{t}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* How */}
        <section id="how" className="scroll-mt-20 bg-blush/60 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <SectionHead eyebrow="How to buy" title="From sign-up to delivery in four steps" center />
            <div data-reveal="fade" className="relative mt-14">
              <div className="step-line pointer-events-none absolute left-[12.5%] right-[12.5%] top-[3.6rem] hidden h-px bg-gradient-to-r from-rose-soft via-rose to-rose-soft lg:block" aria-hidden />
              <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((s, i) => (
                  <li key={s.title} data-reveal="zoom" style={d(i * 160)} className="group relative rounded-3xl bg-white p-7 text-center shadow-[0_20px_40px_-30px_rgba(58,20,38,0.4)] transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_30px_60px_-30px_rgba(58,20,38,0.55)]">
                    <span className="relative mx-auto flex size-16 items-center justify-center rounded-full border border-rose-soft bg-pearl font-display text-3xl italic text-rose-deep transition-all duration-500 group-hover:scale-110 group-hover:bg-noir group-hover:text-rose-soft">{i + 1}</span>
                    <h3 className="mt-4 font-display text-2xl font-medium">{s.title}</h3>
                    <p className="mt-2 font-light text-mauve">{s.text}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-12 text-center" data-reveal="zoom">
              <Link href="/register" className="btn-lux shine bg-noir text-white hover:bg-wine">
                Start with step one <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl px-5 sm:px-6">
            <SectionHead eyebrow="FAQ" title="Questions buyers ask us" center />
            <div data-reveal="blur" style={d(120)} className="faq mt-12 divide-y divide-rose-soft/70 overflow-hidden rounded-3xl border border-rose-soft/70 bg-white">
              {FAQ.map((f) => (
                <details key={f.q} className="group px-6 py-1 transition-colors duration-300 open:bg-blush/50">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 font-display text-xl font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-rose-soft font-sans text-lg text-rose transition-all duration-500 group-open:rotate-[135deg] group-open:bg-noir group-open:text-rose-soft" aria-hidden>+</span>
                  </summary>
                  <p className="pb-6 font-light text-mauve">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" data-spotlight data-sparkle-trail className="relative scroll-mt-20 overflow-hidden bg-[linear-gradient(160deg,#22131b,#120b10_60%,#24121a)] text-white">
          <div className="spotlight" aria-hidden />
          <div className="pointer-events-none absolute -right-40 top-1/2 hidden w-[30rem] -translate-y-1/2 opacity-[0.12] lg:block" aria-hidden>
            <div className="spin-slow"><BigDiamond className="w-full" /></div>
          </div>
          <Sparkles className="text-rose-soft" />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-28">
            <div data-reveal="left">
              <h2 className="font-display text-4xl font-light leading-tight sm:text-5xl lg:text-6xl">Ready to see what is <em className="rose-text">in stock?</em></h2>
              <p className="mt-5 max-w-lg font-light text-white/80 sm:text-lg">Request trade access today. Once approved, you can browse our full catalogue from your phone or computer, any time.</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/register" className="btn-lux shine bg-white text-noir hover:bg-blush">Request trade access</Link>
                <Link href="/login" className="btn-lux shine border border-white/40 hover:border-white hover:bg-white/10">I already have access</Link>
              </div>
            </div>
            <div data-reveal="right" style={d(150)} className="rounded-3xl border border-white/15 bg-white/5 p-7 backdrop-blur-md transition-colors duration-500 hover:border-rose-soft/50">
              <h3 className="font-display text-3xl font-light text-rose-soft">Talk to us</h3>
              <ul className="mt-5 space-y-4 font-light">
                {wa && (
                  <li><a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-rose-soft"><MessageCircle className="size-5 text-rose" aria-hidden />Message us on WhatsApp</a></li>
                )}
                {SITE.phone && (
                  <li><a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:text-rose-soft"><Phone className="size-5 text-rose" aria-hidden />{SITE.phone}</a></li>
                )}
                {SITE.email && (
                  <li><a href={`mailto:${SITE.email}`} className="flex items-center gap-3 break-all hover:text-rose-soft"><Mail className="size-5 shrink-0 text-rose" aria-hidden />{SITE.email}</a></li>
                )}
                {SITE.address && (
                  <li className="flex items-start gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-rose" aria-hidden />{SITE.address}</li>
                )}
                {!wa && !SITE.phone && !SITE.email && (
                  <li className="text-white/80">Request access and our team will get in touch with you.</li>
                )}
              </ul>
              {SITE.hours && <p className="mt-6 border-t border-white/10 pt-4 text-sm text-white/60">{SITE.hours}</p>}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-noir text-white/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} className="h-10 w-auto" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-[0.7rem] uppercase tracking-[0.2em]">
            {NAV.map((n) => <a key={n.href} href={n.href} className="hover:text-rose-soft">{n.label}</a>)}
            <Link href="/login" className="hover:text-rose-soft">Sign in</Link>
          </nav>
        </div>
        <p className="border-t border-white/10 px-5 py-6 text-center text-xs text-white/45">© {new Date().getFullYear()} {SITE.name}. For trade buyers only.</p>
      </footer>
    </div>
  );
}

/** A section heading whose words rise in one after another. */
function SectionHead({ eyebrow, title, text, center }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <div data-reveal="fade" className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-deep">{eyebrow}</p>
      <h2 className="mt-4 font-display text-4xl font-light leading-tight sm:text-5xl">
        {title.split(" ").map((w, i) => (
          <Fragment key={i}><span className="w" style={{ "--i": i } as CSSProperties}>{w}</span>{" "}</Fragment>
        ))}
      </h2>
      {text && <p className="mt-5 font-light text-mauve sm:text-lg">{text}</p>}
    </div>
  );
}
