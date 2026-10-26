import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = { title: "Sign in — IN-GRES AI" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue your groundwater research.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
