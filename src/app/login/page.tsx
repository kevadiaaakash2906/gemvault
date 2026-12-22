import { redirect } from "next/navigation";

/** Sign in is a panel on the home page. */
export default function LoginPage() {
  redirect("/?open=login");
}
