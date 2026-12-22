/**
 * Details shown on the public website (the home page at "/").
 * Fill these in with your real business details. Anything left empty is simply not shown.
 */
export const SITE: Record<"name" | "tagline" | "email" | "phone" | "whatsapp" | "instagram" | "address" | "hours", string> = {
  name: "Vinere Jewellery",
  tagline: "Lab-grown diamond jewellery for the trade",
  email: "vinerejewelsnyc@gmail.com",
  phone: "",            // e.g. "+1 212 555 0123"
  whatsapp: "12014563015", // digits only, with the country code
  instagram: "vinerejewelry", // the account name, without the @
  address: "1185 6th Ave, Suite 208, New York, NY 10036",
  hours: "",            // e.g. "Monday to Friday, 10:00 to 18:00 ET"
};

/** The Instagram page, or null when no account is set. */
export const instagramLink = SITE.instagram ? `https://www.instagram.com/${SITE.instagram}/` : null;

/** A WhatsApp chat link, or null when no number is set. */
export function whatsappLink(message = "Hello, I would like to know more about your collection."): string | null {
  const digits = SITE.whatsapp.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
