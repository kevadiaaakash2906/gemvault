import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Gem, Layers, Lock, Mail, MapPin, MessageCircle, Phone, Search, ShieldCheck, Sparkles as SparkleIcon, Truck } from "lucide-react";
import { GemMark } from "@/components/gem-mark";
import { HeroDiamond } from "@/components/site/hero-diamond";
import { ShapeExplorer } from "@/components/site/shape-explorer";
import { ShapeIcon } from "@/components/site/shape-icon";
import { SiteMotion } from "@/components/site/site-motion";
import { Sparkles } from "@/components/site/sparkles";
import { SITE, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} | ${SITE.tagline}` },
  description: "Diamond jewellery for retailers and wholesale buyers. Request trade access to browse our live stock, with shapes, carat weights and prices.",
  robots: { index: true, follow: true },
};

const NAV = [
  { href: "#collections", label: "Collections" },
  { href: "#why", label: "Why Vinere" },
  { href: "#how", label: "How to buy" },
  { href: "#faq", label: "FAQ" },
  { href: "#contact", label: "Contact" },
];

const COLLECTIONS = [
  { name: "Rings", text: "Solitaires, halos, bands and cocktail rings.", shape: "Round" },
  { name: "Earrings", text: "Studs, hoops, drops and huggies.", shape: "Pear" },
  { name: "Pendants", text: "Solitaire, cluster and fancy-shape pendants.", shape: "Heart" },
  { name: "Bracelets", text: "Tennis, bangle and chain bracelets.", shape: "Oval" },
  { name: "Necklaces", text: "Riviera, station and statement necklaces.", shape: "Emerald" },
  { name: "Bridal", text: "Engagement rings and matching wedding bands.", shape: "Cushion" },
] as const;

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

const TRUST = ["Natural diamonds", "Hallmarked gold", "Live stock catalogue", "Insured delivery", "Certificates on request", "Made to order"];

const btnBase = "shine min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md px-5 text-sm font-semibold transition-colors";

/** Delay for a staggered animation, in milliseconds. */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const btn = `inline-flex ${btnBase}`;

export default function Home() {
  const wa = whatsappLink();
  return (
    <div className="bg-ivory text-charcoal">
      <SiteMotion />
      <div className="scroll-progress" aria-hidden />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2">Skip to content</a>

      {/* Header */}
      <header className="site-header sticky top-0 z-40 border-b border-white/10 bg-forest/95 backdrop-blur supports-[backdrop-filter]:bg-forest/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label={`${SITE.name} home`}>
            <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} priority className="site-logo h-11 w-auto" />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-md px-3 py-2 text-sm text-ivory/85 hover:bg-white/10 hover:text-ivory">{n.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className={`${btnBase} hidden px-3 text-gold-soft hover:bg-white/10 sm:inline-flex`}>Sign in</Link>
            <Link href="/register" className={`${btn} bg-gold text-forest-deep hover:bg-gold-soft`}>Request access</Link>
            <details className="group relative lg:hidden">
              <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-md text-ivory hover:bg-white/10 [&::-webkit-details-marker]:hidden" aria-label="Menu">
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              </summary>
              <div className="pop-in absolute right-0 mt-2 w-56 rounded-lg border border-gold-soft/40 bg-forest-deep p-2 shadow-xl">
                {NAV.map((n) => (
                  <a key={n.href} href={n.href} className="block rounded-md px-3 py-2.5 text-ivory hover:bg-white/10">{n.label}</a>
                ))}
                <Link href="/login" className="block rounded-md px-3 py-2.5 text-gold-soft hover:bg-white/10 sm:hidden">Sign in</Link>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section data-spotlight className="relative overflow-hidden bg-forest text-ivory">
          <GemMark className="spin-slow pointer-events-none absolute -right-24 top-1/2 size-[34rem] -translate-y-1/2 text-gold/15 sm:-right-10" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(176,141,60,0.18),transparent_60%)]" />
          <div className="spotlight" aria-hidden />
          <Sparkles />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.25fr_1fr] lg:py-32">
            <div>
              <p className="rise text-xs font-semibold uppercase tracking-[0.25em] text-gold-soft">For retailers and wholesale buyers</p>
              <h1 className="mt-5 max-w-3xl font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">
                <span className="rise inline-block" style={d(120)}>Fine diamond jewellery,</span>{" "}
                <span className="rise gold-text inline-block" style={d(260)}>made for the trade.</span>
              </h1>
              <p className="rise mt-6 max-w-xl text-lg text-ivory/80" style={d(400)}>
                Browse our live stock of rings, earrings, pendants and more. See every shape, carat weight and price in one place, then order directly from the maker.
              </p>
              <div className="rise mt-10 flex flex-wrap gap-3" style={d(540)}>
                <Link href="/register" className={`${btn} bg-gold px-6 text-forest-deep hover:bg-gold-soft`}>
                  Request trade access <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/login" className={`${btn} border border-gold-soft/50 px-6 text-ivory hover:bg-white/10`}>
                  <Lock className="size-4" aria-hidden /> Sign in to the catalogue
                </Link>
              </div>
            </div>
            <div className="rise relative mx-auto w-56 sm:w-72 lg:w-full lg:max-w-sm" style={d(300)}>
              <div className="pointer-events-none absolute inset-[-15%] rounded-full bg-[radial-gradient(circle,rgba(228,211,163,0.28),transparent_65%)]" aria-hidden />
              <div className="float relative">
                <HeroDiamond className="w-full drop-shadow-[0_20px_40px_rgba(0,0,0,0.35)]" />
              </div>
            </div>
          </div>
          <div className="relative border-t border-white/10 bg-forest-deep/60 py-5 text-sm text-ivory/80">
            <div className="marquee-wrap">
              <div className="marquee">
                {[0, 1].map((copy) => (
                  <ul key={copy} className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={copy === 1 ? true : undefined}>
                    {TRUST.map((t) => (
                      <li key={t} className="flex items-center gap-2 whitespace-nowrap"><Gem className="size-4 shrink-0 text-gold" aria-hidden />{t}</li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Collections */}
        <section id="collections" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div data-reveal><SectionHead eyebrow="Collections" title="Designs for every counter" text="From everyday diamond studs to bridal statement pieces. Approved buyers see each design with its live stock and specifications." /></div>
            <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {COLLECTIONS.map((c, i) => (
                <div key={c.name} data-reveal style={d((i % 3) * 110)}>
                <Link href="/register" data-tilt className="tilt shine group relative block h-full overflow-hidden rounded-xl border border-gold-soft/60 bg-white p-3 sm:p-6 hover:border-gold hover:shadow-[0_24px_50px_-24px_rgba(18,57,43,0.5)]">
                  <span className="glare" aria-hidden />
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-parchment to-ivory">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(176,141,60,0.22),transparent_60%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden />
                    <div className="opacity-0 transition-opacity duration-500 group-hover:opacity-100"><Sparkles className="text-gold" points={[[18, 22, 0.7, 0], [78, 30, 0.9, 0.6], [66, 74, 0.6, 1.2]]} /></div>
                    <ShapeIcon shape={c.shape} className="relative size-14 text-gold-deep transition-transform duration-700 ease-out group-hover:rotate-[10deg] group-hover:scale-110 sm:size-24" />
                  </div>
                  <h3 className="mt-3 font-display text-xl text-forest sm:mt-5 sm:text-2xl">{c.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft sm:text-base">{c.text}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-deep">
                    View stock <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Shapes */}
        <section className="border-y border-gold-soft/60 bg-parchment/60 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div data-reveal><SectionHead eyebrow="Diamond shapes" title="Search by the shape your customer wants" text="Tap a shape to see what it is best for." center /></div>
            <div data-reveal style={d(150)}><ShapeExplorer /></div>
          </div>
        </section>

        {/* Why */}
        <section id="why" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div data-reveal><SectionHead eyebrow="Why Vinere" title="Buying made simple for the trade" text="We built our buyer catalogue so you can find the right piece quickly, with no back-and-forth over basic details." /></div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {WHY.map(({ icon: Icon, title, text }, i) => (
                <div key={title} data-reveal style={d((i % 3) * 110)} className="group rounded-xl border border-transparent p-4 transition-colors duration-300 hover:border-gold-soft/70 hover:bg-white sm:p-5">
                  <span className="flex size-12 items-center justify-center rounded-lg bg-forest text-gold-soft transition-all duration-500 group-hover:-translate-y-1 group-hover:rotate-[8deg] group-hover:shadow-[0_12px_28px_-10px_rgba(176,141,60,0.8)]"><Icon className="size-6" aria-hidden /></span>
                  <h3 className="mt-4 font-display text-xl text-forest">{title}</h3>
                  <p className="mt-2 text-ink-soft">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Craft */}
        <section className="bg-forest-deep text-ivory">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-24">
            <div data-reveal className="relative mx-auto aspect-square w-full max-w-md">
              <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(176,141,60,0.35),transparent_65%)]" />
              <Sparkles />
              <div className="spin-slow relative size-full">
                <GemMark className="gem-draw size-full text-gold-soft" />
              </div>
            </div>
            <div data-reveal style={d(150)}>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-soft">Our craft</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl">Every piece checked by hand before it reaches you</h2>
              <p className="mt-5 text-ivory/80">
                Each design is made by experienced craftsmen and set with carefully matched diamonds. Before a piece goes into stock we check the setting, the finish and the weights, so the details you see in the catalogue match the piece in your hand.
              </p>
              <ul className="mt-8 space-y-3">
                {["Diamonds matched for colour and clarity across a piece", "Gross, net and diamond weights recorded for every item", "Polishing and setting inspected before dispatch"].map((t, i) => (
                  <li key={t} data-reveal style={d(300 + i * 140)} className="flex gap-3"><BadgeCheck className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden /><span>{t}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* How */}
        <section id="how" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div data-reveal><SectionHead eyebrow="How to buy" title="From sign-up to delivery in four steps" center /></div>
            <div data-reveal className="relative mt-12">
            <div className="step-line pointer-events-none absolute left-[12.5%] right-[12.5%] top-[3.25rem] hidden h-px bg-gradient-to-r from-gold-soft via-gold to-gold-soft lg:block" aria-hidden />
            <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} data-reveal style={d(i * 160)} className="group relative rounded-xl border border-gold-soft/60 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_20px_40px_-24px_rgba(18,57,43,0.45)]">
                  <span className="relative flex size-14 items-center justify-center rounded-full border border-gold bg-ivory font-display text-2xl text-gold-deep transition-colors duration-300 group-hover:bg-forest group-hover:text-gold-soft">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 font-display text-xl text-forest">{s.title}</h3>
                  <p className="mt-2 text-ink-soft">{s.text}</p>
                </li>
              ))}
            </ol>
            </div>
            <div className="mt-10 text-center">
              <Link href="/register" className={`${btn} bg-forest px-6 text-ivory hover:bg-forest-deep`}>
                Start with step one <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-gold-soft/60 bg-parchment/40 py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div data-reveal><SectionHead eyebrow="FAQ" title="Questions buyers ask us" center /></div>
            <div data-reveal style={d(120)} className="faq mt-10 divide-y divide-gold-soft/70 rounded-xl border border-gold-soft/70 bg-white">
              {FAQ.map((f) => (
                <details key={f.q} className="group px-5 py-1 transition-colors open:bg-parchment/30">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-medium text-forest [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-gold-soft text-lg text-gold transition-all duration-300 group-open:rotate-45 group-open:bg-forest group-open:text-gold-soft" aria-hidden>+</span>
                  </summary>
                  <p className="pb-5 text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contact / CTA */}
        <section id="contact" data-spotlight className="relative scroll-mt-20 overflow-hidden bg-forest text-ivory">
          <div className="spotlight" aria-hidden />
          <Sparkles />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-24">
            <div data-reveal>
              <h2 className="font-display text-3xl sm:text-4xl">Ready to see what is <span className="gold-text">in stock?</span></h2>
              <p className="mt-4 max-w-lg text-ivory/80">Request trade access today. Once approved, you can browse our full catalogue from your phone or computer, any time.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className={`${btn} bg-gold px-6 text-forest-deep hover:bg-gold-soft`}>Request trade access</Link>
                <Link href="/login" className={`${btn} border border-gold-soft/50 px-6 hover:bg-white/10`}>I already have access</Link>
              </div>
            </div>
            <div data-reveal style={d(150)} className="rounded-xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm transition-colors duration-300 hover:border-gold-soft/40">
              <h3 className="font-display text-xl text-gold-soft">Talk to us</h3>
              <ul className="mt-4 space-y-4">
                {wa && (
                  <li><a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-gold-soft"><MessageCircle className="size-5 text-gold" aria-hidden />Message us on WhatsApp</a></li>
                )}
                {SITE.phone && (
                  <li><a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:text-gold-soft"><Phone className="size-5 text-gold" aria-hidden />{SITE.phone}</a></li>
                )}
                {SITE.email && (
                  <li><a href={`mailto:${SITE.email}`} className="flex items-center gap-3 hover:text-gold-soft"><Mail className="size-5 text-gold" aria-hidden />{SITE.email}</a></li>
                )}
                {SITE.address && (
                  <li className="flex items-start gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />{SITE.address}</li>
                )}
                {!wa && !SITE.phone && !SITE.email && (
                  <li className="text-ivory/80">Request access and our team will get in touch with you.</li>
                )}
              </ul>
              {SITE.hours && <p className="mt-6 border-t border-white/10 pt-4 text-sm text-ivory/60">{SITE.hours}</p>}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-forest-deep text-ivory/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} className="h-10 w-auto" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {NAV.map((n) => <a key={n.href} href={n.href} className="hover:text-gold-soft">{n.label}</a>)}
            <Link href="/login" className="hover:text-gold-soft">Sign in</Link>
          </nav>
        </div>
        <p className="border-t border-white/10 px-4 py-5 text-center text-xs text-ivory/50">© {new Date().getFullYear()} {SITE.name}. For trade buyers only.</p>
      </footer>
    </div>
  );
}

function SectionHead({ eyebrow, title, text, center }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-deep">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl text-forest sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-lg text-ink-soft">{text}</p>}
    </div>
  );
}
