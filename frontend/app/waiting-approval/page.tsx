import { Clock } from "lucide-react";
import AuthCard from "@/components/AuthCard";
import { ButtonLink } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";

// Opens after sign-in or registration, when an administrator has to approve the account first.
export default function WaitingApprovalPage() {
  return (
    <AuthCard
      title="Your account is waiting"
      subtitle="An administrator has to approve it before you can use the portal."
      footer={<TextLink href="/">Go to the start page</TextLink>}
    >
      <div className="flex gap-3 rounded-control bg-warn-soft p-4 text-sm text-warn">
        <Clock aria-hidden className="mt-0.5 size-5 shrink-0" />
        <p>
          The administrators can see your request. You don&apos;t have to register again. If it takes long, ask the
          office of your institute.
        </p>
      </div>
      <p className="mt-5 text-sm">
        After the approval, sign in the same way as before: with Google, or with your email and password.
      </p>
      <ButtonLink href="/login" variant="primary" className="mt-6 w-full">
        Back to sign in
      </ButtonLink>
    </AuthCard>
  );
}
