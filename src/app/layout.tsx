import type { Metadata, Viewport } from "next";
import "./globals.css"; // first: declares the cascade-layer order
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "@/astryx-themes";
import { FONT_VARS } from "@/lib/lux-theme";

export const metadata: Metadata = {
  // Turns the share picture into a full address. Left out, Next.js uses the address Vercel gives the site.
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: { default: "Vinere", template: "%s | Vinere" },
  description: "Jewellery inventory, sales and seller management.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={FONT_VARS}>
      <body>
        <Theme theme={themes[defaultThemeSlug]} mode="light">{children}</Theme>
      </body>
    </html>
  );
}
