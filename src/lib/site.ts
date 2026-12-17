/**
 * Details shown on the public website (the home page at "/").
 * Fill these in with your real business details. Anything left empty is simply not shown.
 */
export const SITE: Record<"name" | "tagline" | "email" | "phone" | "whatsapp" | "address" | "hours", string> = {
  name: "Vinere Jewellery",
  tagline: "Fine diamond jewellery for the trade",
  email: "",            // e.g. "trade@yourdomain.com"
  phone: "",            // e.g. "+91 98765 43210"
  whatsapp: "",         // digits only with country code, e.g. "919876543210"
  address: "",          // e.g. "Office 12, Diamond Market, Surat, Gujarat"
  hours: "Monday to Saturday, 10:00 to 19:00 IST",
};

/** A WhatsApp chat link, or null when no number is set. */
export function whatsappLink(message = "Hello, I would like to know more about your collection."): string | null {
  const digits = SITE.whatsapp.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
