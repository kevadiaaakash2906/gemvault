import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Request catalogue access" };

export default function RegisterPage() {
  return (
    <AuthShell title="Request catalogue access" intro="Create an account to see our available designs. We review every request before access is given.">
      <RegisterForm />
      <p className="mt-6 text-sm">
        <Link href="/login" className="font-medium text-gold-deep underline underline-offset-4">
          Already approved? Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
