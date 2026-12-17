import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Gem, Layers, Lock, Mail, MapPin, MessageCircle, Phone, Search, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { GemMark } from "@/components/gem-mark";
import { SHAPE_NAMES, ShapeIcon } from "@/components/site/shape-icon";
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
  { icon: Sparkles, title: "Made to order", text: "Like a design but need a different size, metal or diamond? We can make it for you." },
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

const btnBase = "min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md px-5 text-sm font-semibold transition-colors";
const btn = `inline-flex ${btnBase}`;

export default function Home() {
  const wa = whatsappLink();
  return (
    <div className="bg-ivory text-charcoal">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2">Skip to content</a>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-forest/95 backdrop-blur supports-[backdrop-filter]:bg-forest/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label={`${SITE.name} home`}>
            <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} priority className="h-11 w-auto" />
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
        <section className="relative overflow-hidden bg-forest text-ivory">
          <GemMark className="pointer-events-none absolute -right-24 top-1/2 size-[34rem] -translate-y-1/2 text-gold/20 sm:-right-10" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(176,141,60,0.18),transparent_60%)]" />
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-soft">For retailers and wholesale buyers</p>
            <h1 className="mt-5 max-w-3xl font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">
              Fine diamond jewellery, <span className="text-gold-soft">made for the trade.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ivory/80">
              Browse our live stock of rings, earrings, pendants and more. See every shape, carat weight and price in one place, then order directly from the maker.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/register" className={`${btn} bg-gold px-6 text-forest-deep hover:bg-gold-soft`}>
                Request trade access <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/login" className={`${btn} border border-gold-soft/50 px-6 text-ivory hover:bg-white/10`}>
                <Lock className="size-4" aria-hidden /> Sign in to the catalogue
              </Link>
            </div>
          </div>
          <div className="relative border-t border-white/10 bg-forest-deep/60">
            <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-3 px-4 py-5 text-sm text-ivory/80 sm:px-6 md:grid-cols-4">
              {["Natural diamonds", "Hallmarked gold", "Live stock catalogue", "Insured delivery"].map((t) => (
                <li key={t} className="flex items-center gap-2"><Gem className="size-4 shrink-0 text-gold" aria-hidden />{t}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Collections */}
        <section id="collections" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead eyebrow="Collections" title="Designs for every counter" text="From everyday diamond studs to bridal statement pieces. Approved buyers see each design with its live stock and specifications." />
            <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {COLLECTIONS.map((c) => (
                <Link key={c.name} href="/register" className="group relative overflow-hidden rounded-xl border border-gold-soft/60 bg-white p-3 transition-shadow sm:p-6 hover:shadow-lg">
                  <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-gradient-to-br from-parchment to-ivory">
                    <ShapeIcon shape={c.shape} className="size-14 text-gold-deep sm:size-24 transition-transform duration-300 group-hover:scale-110" />
                  </div>
                  <h3 className="mt-3 font-display text-xl text-forest sm:mt-5 sm:text-2xl">{c.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft sm:text-base">{c.text}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-deep">
                    View stock <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Shapes */}
        <section className="border-y border-gold-soft/60 bg-parchment/60 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead eyebrow="Diamond shapes" title="Search by the shape your customer wants" center />
            <ul className="mt-10 grid grid-cols-3 gap-6 sm:grid-cols-5 lg:grid-cols-9">
              {SHAPE_NAMES.map((s) => (
                <li key={s} className="flex flex-col items-center gap-2 text-center">
                  <span className="flex size-20 items-center justify-center rounded-full border border-gold-soft bg-white">
                    <ShapeIcon shape={s} className="size-11 text-forest" />
                  </span>
                  <span className="text-sm font-medium">{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Why */}
        <section id="why" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead eyebrow="Why Vinere" title="Buying made simple for the trade" text="We built our buyer catalogue so you can find the right piece quickly, with no back-and-forth over basic details." />
            <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {WHY.map(({ icon: Icon, title, text }) => (
                <div key={title}>
                  <span className="flex size-12 items-center justify-center rounded-lg bg-forest text-gold-soft"><Icon className="size-6" aria-hidden /></span>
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
            <div className="relative mx-auto aspect-square w-full max-w-md">
              <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(176,141,60,0.35),transparent_65%)]" />
              <GemMark className="relative size-full text-gold-soft" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-soft">Our craft</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl">Every piece checked by hand before it reaches you</h2>
              <p className="mt-5 text-ivory/80">
                Each design is made by experienced craftsmen and set with carefully matched diamonds. Before a piece goes into stock we check the setting, the finish and the weights, so the details you see in the catalogue match the piece in your hand.
              </p>
              <ul className="mt-8 space-y-3">
                {["Diamonds matched for colour and clarity across a piece", "Gross, net and diamond weights recorded for every item", "Polishing and setting inspected before dispatch"].map((t) => (
                  <li key={t} className="flex gap-3"><BadgeCheck className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden /><span>{t}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* How */}
        <section id="how" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead eyebrow="How to buy" title="From sign-up to delivery in four steps" center />
            <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative rounded-xl border border-gold-soft/60 bg-white p-6">
                  <span className="font-display text-4xl text-gold">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 font-display text-xl text-forest">{s.title}</h3>
                  <p className="mt-2 text-ink-soft">{s.text}</p>
                </li>
              ))}
            </ol>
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
            <SectionHead eyebrow="FAQ" title="Questions buyers ask us" center />
            <div className="mt-10 divide-y divide-gold-soft/70 rounded-xl border border-gold-soft/70 bg-white">
              {FAQ.map((f) => (
                <details key={f.q} className="group px-5 py-1">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-medium text-forest [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="text-xl text-gold transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="pb-5 text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contact / CTA */}
        <section id="contact" className="scroll-mt-20 bg-forest text-ivory">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-24">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl">Ready to see what is in stock?</h2>
              <p className="mt-4 max-w-lg text-ivory/80">Request trade access today. Once approved, you can browse our full catalogue from your phone or computer, any time.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className={`${btn} bg-gold px-6 text-forest-deep hover:bg-gold-soft`}>Request trade access</Link>
                <Link href="/login" className={`${btn} border border-gold-soft/50 px-6 hover:bg-white/10`}>I already have access</Link>
              </div>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 p-6">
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
