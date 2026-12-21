import type { Metadata, Viewport } from "next";
import "./globals.css"; // first: declares the cascade-layer order
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "@/astryx-themes";

export const metadata: Metadata = {
  title: { default: "Vinere", template: "%s | Vinere" },
  description: "Jewellery inventory, sales and seller management.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <Theme theme={themes[defaultThemeSlug]}>{children}</Theme>
      </body>
    </html>
  );
}
