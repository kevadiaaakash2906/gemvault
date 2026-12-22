import { redirect } from "next/navigation";

/** Request access is a panel on the home page. ?for= names the piece the person tapped. */
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const { for: about } = await searchParams;
  redirect(`/?open=register${typeof about === "string" && about ? `&for=${encodeURIComponent(about)}` : ""}`);
}
