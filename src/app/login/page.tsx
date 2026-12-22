import { redirect } from "next/navigation";

/** Sign in is a panel on the home page. ?for= names the piece the person tapped. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const { for: about } = await searchParams;
  redirect(`/?open=login${typeof about === "string" && about ? `&for=${encodeURIComponent(about)}` : ""}`);
}
