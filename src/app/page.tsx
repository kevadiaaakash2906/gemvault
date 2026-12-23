import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ChevronDown, FileText, Mail, MessageCircle, Phone, Search, Truck, User } from "lucide-react";
import { LoadingImage } from "@/components/loading-photo";
import { AuthPanel } from "@/components/site/auth-panel";
import { LoopVideo } from "@/components/site/loop-video";
import { Rail } from "@/components/site/rail";
import { SHAPE_NAMES } from "@/components/site/shape-icon";
import { LUX } from "@/lib/lux-theme";
import { instagramLink, SITE, whatsappLink } from "@/lib/site";
import { BANNERS, CATEGORIES, CLOSE_UPS, COLLECTION, ETERNITY, FEATURED, HERO, MENU_VISUAL, type Visual } from "@/lib/site-media";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} | ${SITE.tagline}` },
  description: "Lab-grown diamond jewellery for retailers and wholesale buyers. Request trade access to browse our live stock, with shapes, carat weights and prices.",
  robots: { index: true, follow: true },
  // The picture beside this when the link is shared is src/app/opengraph-image.jpg.
  openGraph: { type: "website", siteName: SITE.name, title: SITE.name, description: `${SITE.tagline}. Request access to see live stock and prices.` },
  twitter: { card: "summary_large_image" },
};

/** Shop links open the catalogue preview, at the right type of jewellery. Signed-in people go on to their own catalogue. */
const CATALOGUE = "/collection";
const shop = (type: string) => `${CATALOGUE}#${type.toLowerCase()}`;
/** The access request. */
const SHOP = "/register";
/** The same, remembering what was tapped: the request form names it and the owner sees it with the request. */
const ask = (piece: string) => `${SHOP}?for=${encodeURIComponent(piece)}`;

const MENU = [
  { title: "Rings", items: ["Solitaire", "Halo", "Hidden halo", "Three stone", "Toi et moi", "Eternity bands", "Side stones"] },
  { title: "Earrings", items: ["Studs", "Halo studs", "Hoops", "Drops", "Clusters", "Climbers"] },
  { title: "Necklaces", items: ["Solitaire pendants", "Tennis", "Station", "Heart", "Halo", "Clusters"] },
  { title: "Bracelets", items: ["Tennis", "Multi-row tennis", "Bangles", "Chain", "Everyday"] },
];

const NAV = [
  { href: CATALOGUE, label: "Catalogue" },
  { href: "#bespoke", label: "Bespoke" },
  { href: "#story", label: "Our story" },
  { href: "#faq", label: "FAQ" },
  { href: "#contact", label: "Contact" },
];

const SERVICES = [
  { icon: Search, title: "Live stock", text: "See what is available today, not last season's brochure." },
  { icon: Truck, title: "Insured delivery", text: "Packed with care and shipped fully insured." },
  { icon: FileText, title: "Memo and invoice", text: "Trade terms and clear records for approved buyers." },
  { icon: BadgeCheck, title: "Certificates", text: "Available on request for eligible diamonds." },
];

const FAQ = [
  { q: "Are your diamonds lab-grown?", a: "Yes. Every diamond we sell is lab-grown. It is a real diamond, grown in a laboratory instead of mined." },
  { q: "Who can buy from Vinere?", a: "We sell to jewellery retailers, wholesalers and trade buyers. Request access with your company name and we will review it." },
  { q: "Why do I need to be approved to see prices?", a: "Our catalogue shows trade prices and live stock, so we share it only with verified buyers." },
  { q: "Can you make a design in a different size or metal?", a: "Yes. Send us the design and the changes you need, and we will give you a price and a delivery time." },
  { q: "How do payment and delivery work?", a: "Once you confirm your order we send an invoice. Approved buyers can also take pieces on memo. Delivery is insured, or you can collect from our office." },
];

const btnDark = "inline-flex min-h-12 items-center justify-center gap-2 bg-noir px-8 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-rose-deep";
const btnLight = "inline-flex min-h-12 items-center justify-center gap-2 bg-white px-8 text-xs font-medium uppercase tracking-[0.14em] text-noir transition-colors hover:bg-blush";
const textLink = "group inline-flex min-h-11 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] underline decoration-1 underline-offset-[6px]";

export default function Home() {
  const wa = whatsappLink();
  return (
    <div className={`${LUX} overflow-x-clip bg-white text-noir`}>
      <AuthPanel />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-white focus:px-5 focus:py-2">Skip to content</a>

      {/* Announcement bar */}
      <p className="bg-noir px-4 py-2.5 text-center text-xs uppercase tracking-[0.14em] text-white/85">
        For the trade only · <Link href={SHOP} className="underline underline-offset-4 hover:text-rose-soft">Request access</Link> to see live stock and prices
      </p>

      {/* Header: menu on the left, logo in the middle, account on the right */}
      <header className="sticky top-0 z-40 border-b border-noir/10 bg-white/95 backdrop-blur">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-3 sm:px-6">
          <nav aria-label="Main" className="flex items-center">
            <details className="group relative lg:hidden">
              <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden" aria-label="Menu">
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 8h16M4 16h16" /></svg>
              </summary>
              <div className="absolute left-0 mt-3 max-h-[75vh] w-72 overflow-y-auto border border-noir/10 bg-white p-2 shadow-xl">
                {MENU.map((m) => (
                  <Link key={m.title} href={shop(m.title)} className="block px-4 py-3 text-sm uppercase tracking-[0.18em] hover:bg-blush">{m.title}</Link>
                ))}
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className="block px-4 py-3 text-sm uppercase tracking-[0.18em] hover:bg-blush">{n.label}</Link>
                ))}
                <Link href="/login" className="block px-4 py-3 text-sm uppercase tracking-[0.18em] text-rose-deep hover:bg-blush">Sign in</Link>
              </div>
            </details>
            <div className="mega group/mega hidden lg:block">
              <button type="button" className="flex min-h-11 items-center gap-1 px-2 text-xs xl:px-3 font-medium uppercase tracking-[0.14em]" aria-haspopup="true">
                Shop <ChevronDown className="size-3.5 transition-transform group-hover/mega:rotate-180 group-focus-within/mega:rotate-180" aria-hidden />
              </button>
              <div className="mega-panel absolute inset-x-0 top-full border-y border-noir/10 bg-white shadow-[0_30px_40px_-30px_rgba(0,0,0,0.25)]">
                <div className="mx-auto grid max-w-7xl grid-cols-[repeat(4,1fr)_1.3fr] gap-8 px-6 py-10">
                  {MENU.map((m) => (
                    <div key={m.title}>
                      <Link href={shop(m.title)} className="font-display text-xl font-medium hover:text-rose-deep">{m.title}</Link>
                      <ul className="mt-3 space-y-2 text-sm font-light text-mauve">
                        {m.items.map((it) => <li key={it}><Link href={shop(m.title)} className="hover:text-noir">{it}</Link></li>)}
                        <li><Link href={shop(m.title)} className="text-noir underline underline-offset-4">Shop all</Link></li>
                      </ul>
                    </div>
                  ))}
                  <Link href={shop("Bracelets")} className="group relative block self-start overflow-hidden">
                    <VisualBox v={MENU_VISUAL} className="aspect-[4/3]" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-5 font-display text-2xl text-white">Tennis bracelets</span>
                  </Link>
                </div>
              </div>
            </div>
            <div className="hidden lg:flex">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex min-h-11 items-center whitespace-nowrap px-2 text-xs xl:px-3 font-medium uppercase tracking-[0.14em] hover:text-rose-deep">{n.label}</Link>
              ))}
            </div>
          </nav>
          <Link href="/" aria-label={`${SITE.name} home`}>
            <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} priority className="h-10 w-auto brightness-0 sm:h-12" />
          </Link>
          <div className="flex items-center justify-end gap-1">
            <Link href="/login" className="flex min-h-11 items-center gap-2 px-3 text-xs font-medium uppercase tracking-[0.14em] hover:text-rose-deep" aria-label="Sign in">
              <User className="size-5" aria-hidden /><span className="hidden sm:inline">Sign in</span>
            </Link>
            <Link href={SHOP} className="hidden min-h-11 items-center bg-noir px-5 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-rose-deep md:inline-flex">Request access</Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero: words on one side, a tall picture on the other */}
        <section className="bg-champagne">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:py-16">
            <div className="order-2 text-center lg:order-1 lg:text-left">
              <h1 className="font-display text-5xl font-light leading-[1.05] sm:text-6xl xl:text-7xl">
                Diamonds made for <em className="font-normal text-rose-deep">your counter</em>
              </h1>
              <p className="mx-auto mt-6 max-w-md font-light text-mauve sm:text-lg lg:mx-0">
                Rings, earrings, necklaces and bracelets set with lab-grown diamonds, made by us and ready to sell. Browse live stock with every shape, carat weight and price.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
                <Link href={SHOP} className={btnDark}>Request trade access <ArrowRight className="size-4" aria-hidden /></Link>
                <Link href={CATALOGUE} className="inline-flex min-h-12 items-center justify-center border border-noir px-8 text-xs font-medium uppercase tracking-[0.14em] transition-colors hover:bg-noir hover:text-white">See the catalogue</Link>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <VisualBox v={HERO} className="aspect-[4/5] max-h-[78vh] w-full" priority />
            </div>
          </div>
        </section>

        {/* Category tiles */}
        <section id="collections" className="scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <Heading title="Shop by type" />
            <ul className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {CATEGORIES.map((c) => (
                <li key={c.name}>
                  <Link href={shop(c.name)} className="group block">
                    <VisualBox v={c} className="aspect-[4/5]" />
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="font-display text-2xl font-medium">{c.name}</span>
                      <span className="hidden text-xs uppercase tracking-[0.14em] text-mauve transition-colors group-hover:text-noir sm:inline">Shop now</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Brand statement */}
        <section className="border-y border-noir/10 py-16 text-center sm:py-24">
          <div className="mx-auto max-w-3xl px-5">
            <p className="font-display text-4xl font-light leading-tight sm:text-5xl lg:text-6xl">Selling sparkle, not just stock</p>
            <p className="mx-auto mt-5 max-w-xl font-light text-mauve sm:text-lg">Every piece is made by our craftsmen and checked by hand, so what you see in the catalogue is what arrives in your store.</p>
          </div>
        </section>

        {/* Shop by shape */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <Heading title="Shop by shape" center />
            {/* Every shape at once, in two centred rows (one from lg), so nobody has to scroll sideways to find theirs. */}
            <ul className="mt-10 flex flex-wrap justify-center gap-y-6 sm:gap-y-8 lg:flex-nowrap">
              {SHAPE_NAMES.map((s) => (
                <li key={s} className="w-1/5 lg:w-auto lg:flex-1">
                  <Link href={ask(`${s} cut`)} className="group flex flex-col items-center gap-2 sm:gap-3">
                    <span className="relative aspect-square w-[88%] max-w-28 rounded-full border border-noir/10 bg-champagne transition-all duration-500 group-hover:border-rose group-hover:bg-blush">
                      {/* Square stones fill their box, so they sit a little smaller to look the same size as the others. */}
                      <Image src={`/media/shapes/${s.toLowerCase()}.webp`} alt="" width={160} height={160} className={`${s === "Princess" || s === "Cushion" ? "size-[57%]" : "size-[65%]"} absolute inset-0 m-auto object-contain transition-transform duration-500 group-hover:scale-110`} />
                    </span>
                    <span className="text-[0.625rem] uppercase tracking-[0.04em] sm:text-xs sm:tracking-[0.14em]">{s}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* One bracelet, with its words beside it */}
        <section className="bg-black text-white">
          <div className="mx-auto grid max-w-7xl gap-2 px-5 pb-14 sm:px-6 md:grid-cols-[2fr_3fr] md:items-center md:gap-10 md:py-10">
            <div className="relative -mx-5 sm:mx-0 md:order-2">
              <LoopVideo src={BANNERS.fancy.video!} poster={BANNERS.fancy.image} className="mx-auto aspect-square w-full object-cover md:aspect-[4/3]" />
              <div className="absolute inset-0 bg-[linear-gradient(to_right,black,transparent_12%,transparent_88%,black),linear-gradient(to_bottom,black,transparent_12%,transparent_88%,black)]" aria-hidden />
            </div>
            <div>
              <h2 className="font-display text-4xl font-light leading-tight sm:text-6xl">Fancy-shape bracelets</h2>
              <p className="mt-4 max-w-sm font-light text-white/85 sm:text-lg">Emerald, pear, marquise and oval cuts, side by side.</p>
              <Link href={shop("Bracelets")} className={`${btnLight} mt-8`}>Shop bracelets</Link>
            </div>
          </div>
        </section>

        {/* Eternity rings: one large close-up, and a photo of each cut */}
        <section className="pt-16 sm:pt-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <Heading title="Eternity rings" text="Diamonds all the way round, in the cut you choose." />
            <div className="mt-10 grid gap-4 sm:gap-5 lg:grid-cols-2">
              <VisualBox v={BANNERS.eternity} className="aspect-square" />
              <ul className="grid grid-cols-2 gap-4 sm:gap-5">
                {ETERNITY.map((r) => (
                  <li key={r.name}>
                    <Link href={ask(`${r.name} eternity ring`)} className="group relative block" aria-label={`${r.name} eternity ring`}>
                      <VisualBox v={r} className="aspect-square" />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8 font-display text-lg leading-none text-white sm:p-5 sm:pt-12 sm:text-2xl">{r.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Featured designs */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <Heading title="Featured designs" />
              <Link href={CATALOGUE} className={textLink}>View all <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
            </div>
            <div className="mt-10">
              <Rail label="Featured designs">
                {FEATURED.map((p) => (
                  <li key={p.name} className="w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[calc((100%-60px)/4)]">
                    <Link href={ask(p.name)} className="group block">
                      <div className="relative overflow-hidden bg-champagne">
                        <Image src={p.image} alt="" width={600} height={600} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 42vw, 72vw" className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      </div>
                      <h3 className="mt-4 font-display text-xl font-medium leading-snug group-hover:text-rose-deep">{p.name}</h3>
                      <p className="mt-1 text-sm font-light text-mauve">{p.detail}</p>
                      <p className="mt-2 text-xs uppercase tracking-[0.14em] text-rose-deep">Sign in for trade price</p>
                    </Link>
                  </li>
                ))}
              </Rail>
            </div>
          </div>
        </section>

        {/* Full-width banner */}
        <WideBanner href={shop("Necklaces")} v={BANNERS.necklace} title="Necklaces that define elegance" text="From delicate tennis styles to statement pieces." cta="Explore necklaces" />

        {/* Bespoke spotlight */}
        <section id="bespoke" className="scroll-mt-24 bg-noir text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:py-24">
            <div>
              <VisualBox v={BANNERS.bespoke} className="aspect-square" />
            </div>
            <div>
              <h2 className="font-display text-4xl font-light leading-tight sm:text-5xl">Made to order, made for your client</h2>
              <p className="mt-6 font-light text-white/75 sm:text-lg">
                Like a design but need another size, metal or centre stone? Send us the brief and we will quote a price and a delivery date. Every piece is set with carefully matched diamonds and inspected before it leaves our workshop.
              </p>
              <ul className="mt-8 space-y-3 font-light">
                {["Any shape, carat weight and metal", "Gross, net and diamond weights recorded for every piece", "Certificates on request for eligible stones"].map((t) => (
                  <li key={t} className="flex gap-3"><BadgeCheck className="mt-0.5 size-5 shrink-0 text-rose-soft" aria-hidden />{t}</li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href={ask("Bespoke order")} className={btnLight}>Start a bespoke order</Link>
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 border border-white/40 px-8 text-xs font-medium uppercase tracking-[0.14em] hover:border-white hover:bg-white/10"><MessageCircle className="size-4" aria-hidden />WhatsApp us</a>}
              </div>
            </div>
          </div>
        </section>

        {/* Two more banners */}
        <section className="px-5 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-2">
            <Banner v={BANNERS.baguette} title="Emerald-cut lines" text="Long, clean stones set end to end." cta="Shop emerald cuts" />
            <Banner v={BANNERS.emerald} title="Mixed cuts" text="Emerald and round diamonds, one after the other." cta="Shop mixed cuts" />
          </div>
        </section>

        {/* Bracelet close-ups, edge to edge */}
        <section aria-label="Bracelets up close" className="mt-16 bg-black sm:mt-24">
          <ul className="grid grid-cols-2 lg:grid-cols-4">
            {CLOSE_UPS.map((c) => (
              <li key={c.name}>
                <Link href={shop("Bracelets")} className="group relative block" aria-label={`${c.name} bracelets`}>
                  <VisualBox v={c} className="aspect-square" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8 font-display text-lg leading-none text-white sm:p-6 sm:pt-14 sm:text-2xl">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Pieces from the printed catalogue */}
        <section className="pt-16 sm:pt-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <Heading title="More from the collection" text="Rings, earrings, pendants and bracelets in 14K gold." />
            <div className="mt-10">
              <Rail label="More from the collection">
                {COLLECTION.map((p) => (
                  <li key={p.name} className="w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[calc((100%-60px)/4)]">
                    <Link href={ask(p.name)} className="group block">
                      <VisualBox v={p} className="aspect-square" />
                      <h3 className="mt-4 font-display text-xl font-medium leading-snug group-hover:text-rose-deep">{p.name}</h3>
                      <p className="mt-1 text-sm font-light text-mauve">{p.detail}</p>
                    </Link>
                  </li>
                ))}
              </Rail>
            </div>
          </div>
        </section>

        {/* Service strip */}
        <section aria-label="Our service" className="py-16 sm:py-20">
          <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-5 sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-noir/10">
            {SERVICES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="px-3 text-center">
                <Icon className="mx-auto size-7 text-rose-deep" strokeWidth={1.3} aria-hidden />
                <h3 className="mt-4 text-xs font-medium uppercase tracking-[0.14em]">{title}</h3>
                <p className="mx-auto mt-2 max-w-[15rem] text-sm font-light text-mauve">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Full-width statement banner */}
        <WideBanner v={BANNERS.statement} title="Made to be noticed" text="A full line of emerald cuts, each in its own bezel." cta="Shop statement bracelets" />

        {/* Our story + FAQ */}
        <section id="story" className="scroll-mt-24 py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
            <div>
              <h2 className="font-display text-4xl font-light leading-tight sm:text-5xl">A workshop that sells to the trade</h2>
              <p className="mt-6 font-light text-mauve sm:text-lg">
                {SITE.name} makes lab-grown diamond jewellery for retailers and wholesalers. We keep our stock online so you can see what is ready to ship today, with the details you need to sell it, before you ever pick up the phone.
              </p>
              <VisualBox v={BANNERS.goldBezels} className="mt-8 aspect-[4/3]" />
            </div>
            <div id="faq" className="scroll-mt-24 self-start divide-y divide-noir/10 border-y border-noir/10">
              {FAQ.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-xl font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="shrink-0 font-sans text-xl font-light transition-transform duration-300 group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="pb-6 font-light text-mauve">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Need help */}
        <section id="contact" className="scroll-mt-24 bg-champagne py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <Heading title="Need help?" text={SITE.hours || "Our team is happy to help with stock, sizes and orders."} center />
            <ul className="mx-auto mt-10 flex max-w-5xl flex-wrap justify-center gap-5 [&>li]:w-full sm:[&>li]:w-[calc(50%-10px)] lg:[&>li]:w-[calc(33.333%-14px)]">
              {SITE.phone && <HelpCard icon={Phone} title="Call us" text={SITE.phone} href={`tel:${SITE.phone.replace(/\s/g, "")}`} cta="Call now" />}
              {wa && <HelpCard icon={MessageCircle} title="WhatsApp" text="Chat with our team" href={wa} cta="Chat now" external />}
              {SITE.email && <HelpCard icon={Mail} title="Email us" text={SITE.email} href={`mailto:${SITE.email}`} cta="Email us" />}
            </ul>
          </div>
        </section>

        {/* Trade list */}
        <section className="py-16 text-center sm:py-24">
          <div className="mx-auto max-w-xl px-5">
            <h2 className="font-display text-4xl font-light sm:text-5xl">Join the {SITE.name.split(" ")[0]} trade list</h2>
            <p className="mt-4 font-light text-mauve">Approved buyers see new designs as soon as they are in stock.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={SHOP} className={btnDark}>Request trade access</Link>
              <Link href="/login" className={textLink}>I already have access</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-noir text-white/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Image src="/vinere-logo-white.png" alt={SITE.name} width={212} height={92} className="h-12 w-auto" />
            <p className="mt-5 max-w-xs text-sm font-light">{SITE.tagline}.</p>
            {SITE.address && <p className="mt-3 max-w-xs text-sm font-light">{SITE.address}</p>}
            {instagramLink && <a href={instagramLink} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-sm font-light underline underline-offset-4 hover:text-white">Instagram: @{SITE.instagram}</a>}
          </div>
          <FooterCol title="Shop" links={MENU.map((m) => ({ href: shop(m.title), label: m.title }))} />
          <FooterCol title="About" links={[{ href: "#story", label: "Our story" }, { href: "#bespoke", label: "Bespoke" }, { href: "#faq", label: "FAQ" }]} />
          <FooterCol title="Trade" links={[{ href: SHOP, label: "Request access" }, { href: "/login", label: "Sign in" }, { href: "#contact", label: "Contact us" }]} />
        </div>
        <p className="border-t border-white/10 px-5 py-6 text-center text-xs text-white/45">© {new Date().getFullYear()} {SITE.name}. For trade buyers only.</p>
      </footer>
    </div>
  );
}

function Heading({ title, text, center }: { title: string; text?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <h2 className="font-display text-4xl font-light leading-tight sm:text-5xl">{title}</h2>
      {text && <p className="mt-3 font-light text-mauve sm:text-lg">{text}</p>}
    </div>
  );
}

/** A looping video with its still, or a photo. Decorative: the label next to it names it. */
function VisualBox({ v, className = "", priority, position = "" }: { v: Visual; className?: string; priority?: boolean; position?: string }) {
  const fit = `size-full object-cover ${position} transition-transform duration-700 group-hover:scale-105`;
  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      {v.video
        ? <LoopVideo src={v.video} poster={v.image} className={fit} />
        : <LoadingImage src={v.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" priority={priority} className={fit} />}
    </div>
  );
}

function Banner({ v, title, text, cta, href = CATALOGUE }: { v: Visual; title: string; text: string; cta: string; href?: string }) {
  return (
    <Link href={href} className="group block overflow-hidden bg-black">
      {/* The words sit on black under the piece, never over the diamonds; the picture fades into them. */}
      <div className="relative">
        <VisualBox v={v} className="aspect-square sm:aspect-[4/3]" />
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black to-transparent" aria-hidden />
      </div>
      <div className="p-6 pt-2 text-white sm:p-8 sm:pt-2">
        <h2 className="font-display text-3xl font-light sm:text-4xl">{title}</h2>
        <p className="mt-1 font-light text-white/85">{text}</p>
        <span className="mt-4 inline-block text-xs font-medium uppercase tracking-[0.14em] underline underline-offset-[6px]">{cta}</span>
      </div>
    </Link>
  );
}

function WideBanner({ v, title, text, cta, href = CATALOGUE }: { v: Visual; title: string; text: string; cta: string; href?: string }) {
  return (
    <section className="group relative overflow-hidden bg-black">
      <VisualBox v={v} className="w-full max-md:aspect-square md:h-[70vh] md:min-h-[26rem]" position="max-md:object-[100%_50%]" />
      <div className="flex items-center max-md:pb-14 md:absolute md:inset-0">
        <div className="mx-auto w-full max-w-7xl px-5 text-white sm:px-6">
          <h2 className="max-w-md font-display text-4xl font-light leading-tight sm:text-6xl">{title}</h2>
          <p className="mt-4 max-w-sm font-light text-white/85 sm:text-lg">{text}</p>
          <Link href={href} className={`${btnLight} mt-8`}>{cta}</Link>
        </div>
      </div>
    </section>
  );
}

function HelpCard({ icon: Icon, title, text, href, cta, external }: { icon: typeof Phone; title: string; text: string; href: string; cta: string; external?: boolean }) {
  return (
    <li className="flex flex-col items-center bg-white p-8 text-center">
      <Icon className="size-7 text-rose-deep" strokeWidth={1.3} aria-hidden />
      <h3 className="mt-4 font-display text-2xl font-medium">{title}</h3>
      <p className="mt-1 break-all text-sm font-light text-mauve">{text}</p>
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="mt-5 inline-flex min-h-11 items-center border border-noir px-6 text-xs font-medium uppercase tracking-[0.14em] transition-colors hover:bg-noir hover:text-white">{cta}</a>
    </li>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm font-light">
        {links.map((l) => <li key={l.label}><Link href={l.href} className="hover:text-rose-soft">{l.label}</Link></li>)}
      </ul>
    </div>
  );
}
