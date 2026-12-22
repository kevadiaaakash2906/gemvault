import { redirect } from "next/navigation";

/** Request access is a panel on the home page. */
export default function RegisterPage() {
  redirect("/?open=register");
}
