import { redirect } from "next/navigation";

// There is no sign-up any more: the office adds people. Old links still work.
export default function RegisterPage() {
  redirect("/login");
}
