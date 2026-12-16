"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, newPasswordSchema, resetRequestSchema } from "@/lib/validation";
import { registerBuyerSchema } from "@/lib/buyer-access";

export type ActionResult = { error?: string; success?: string };

async function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function login(values: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return { error: "Enter a valid email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // Same message for every failure so nobody can discover which emails exist.
  if (error) return { error: "That email and password do not match. Try again or reset your password." };
  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(values: unknown): Promise<ActionResult> {
  const parsed = resetRequestSchema.safeParse(values);
  if (!parsed.success) return { error: "Enter a valid email address." };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteUrl()}/auth/callback?next=/reset-password`,
  });
  // Always the same answer, whether or not the email has an account.
  return { success: "If that email has a Vinere account, a reset link is on its way. Check your inbox and spam folder." };
}

export async function updatePassword(values: unknown): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the password and try again." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "This reset link has expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "We could not change the password. Choose a different one and try again." };
  redirect("/dashboard");
}

/** A buyer asks for catalogue access. The account has no access until the owner approves it. */
export async function registerBuyer(values: unknown): Promise<ActionResult> {
  const parsed = registerBuyerSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    // "Buyer: " keeps the name from clashing with the names the owner gives to staff.
    options: { data: { full_name: `Buyer: ${parsed.data.company}` }, emailRedirectTo: `${await siteUrl()}/auth/callback?next=/portal` },
  });
  if (error) {
    const m = error.message.toLowerCase();
    if (error.code === "signup_disabled" || m.includes("signups not allowed") || m.includes("signup is disabled"))
      return { error: "New sign-ups are switched off. The owner must turn on “Allow new users to sign up” in Supabase (Authentication, Sign In / Providers, Email)." };
    if (error.code === "over_email_send_rate_limit" || m.includes("rate limit"))
      return { error: "Too many emails were sent just now. Please try again in an hour." };
    if (error.code === "weak_password" || m.includes("password"))
      return { error: "That password was refused. Choose a longer, less common one." };
    if (error.code === "user_already_exists" || m.includes("already registered"))
      return { error: "An account with this email already exists. Sign in instead." };
    // Temporary: show the real reason so it can be fixed. Remove the detail once sign-up works.
    return { error: `We could not create the account (${error.code ?? error.status ?? "error"}: ${error.message}).` };
  }
  if (data.user && data.user.identities?.length === 0) return { error: "An account with this email already exists. Sign in instead." };
  if (data.session) redirect("/portal");   // email confirmation is switched off in Supabase
  return { success: "Almost done. Open the confirmation email we sent you. After that, we will review your request and let you know once you are approved." };
}