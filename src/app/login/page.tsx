import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title="Sign in">
      <LoginForm />
      <p className="mt-6 text-sm">
        <Link href="/forgot-password" className="font-medium text-gold-deep underline underline-offset-4">
          Forgot your password?
        </Link>
      </p>
      <p className="mt-3 text-sm text-ink-soft">
        A buyer who wants to see our catalogue?{" "}
        <Link href="/register" className="font-medium text-gold-deep underline underline-offset-4">
          Request access
        </Link>
      </p>
    </AuthShell>
  );
}
