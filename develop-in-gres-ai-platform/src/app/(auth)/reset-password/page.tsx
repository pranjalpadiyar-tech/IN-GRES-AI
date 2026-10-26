"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, Eye, EyeOff } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { api } from "@/lib/client/apiClient";
import { passwordStrengthScore } from "@/lib/passwordStrength";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = passwordStrengthScore(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!token) return setError("This reset link is missing a token. Please request a new one.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        "This reset link is invalid or has expired.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <CheckCircle2 className="h-9 w-9 text-[#69c99a]" />
        <p className="text-sm text-[#9b9b9b]">
          Your password has been reset. All existing sessions have been signed out for your security.
        </p>
        <Link
          href="/login"
          className="mt-2 rounded-full bg-[#e0e0d7] px-5 py-2.5 text-sm font-semibold text-[#080909] hover:bg-white"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#ef7777]/30 bg-[#ef7777]/10 px-4 py-3 text-sm text-[#f0a3a3]">
          {error}
        </div>
      )}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">New password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 pr-10 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#616162] hover:text-[#9b9b9b]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {password && (
          <div className="mt-2 flex h-1.5 gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={`flex-1 rounded-full ${i < strength ? "bg-[#65d8e8]" : "bg-white/10"}`} />
            ))}
          </div>
        )}
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Confirm new password</label>
        <input
          type={showPassword ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
          placeholder="••••••••"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e0e0d7] px-4 py-3 text-sm font-semibold text-[#080909] transition hover:bg-white disabled:opacity-60"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Reset password
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Reset your password" subtitle="Choose a new, strong password for your account.">
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
