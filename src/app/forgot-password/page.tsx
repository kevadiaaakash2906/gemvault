import { redirect } from "next/navigation";

/** Forgot password is a panel on the home page. An expired email link lands here with ?expired=1. */
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  redirect(`/?open=forgot-password${expired ? "&expired=1" : ""}`);
}
