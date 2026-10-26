import AuthShell from "@/components/auth/AuthShell";
import SignupForm from "@/components/auth/SignupForm";

export const metadata = { title: "Create account — IN-GRES AI" };

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" subtitle="Start exploring India's groundwater with a free IN-GRES AI account.">
      <SignupForm />
    </AuthShell>
  );
}
