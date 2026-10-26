"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/client/apiClient";
import { useAuth } from "@/lib/client/AuthContext";
import GoogleButton from "./GoogleButton";
import { LANGUAGES } from "@/lib/i18n/languages";
import { passwordStrengthScore } from "@/lib/passwordStrength";

const STRENGTH_LABELS = ["Very weak", "Weak", "Fair", "Good", "Strong", "Very strong"];
const STRENGTH_COLORS = ["#ef7777", "#ef7777", "#e7b66b", "#e7b66b", "#69c99a", "#65d8e8"];

export default function SignupForm() {
  const router = useRouter();
  const { refresh } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [language, setLanguage] = useState("en");
  const [institution, setInstitution] = useState("");
  const [agree, setAgree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const strength = passwordStrengthScore(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) return setError("Please enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email address.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (!agree) return setError("You must agree to the Terms of Service and Privacy Policy.");

    setLoading(true);
    try {
      await api.post("/auth/register", { name, email, password, language, institution: institution || undefined });
      await refresh();
      setSuccess(true);
      setTimeout(() => router.push("/chat"), 1200);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        "Unable to create your account. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle2 className="h-10 w-10 text-[#69c99a]" />
        <h3 className="font-serif text-lg font-medium text-[#f3f3ec]">Account created</h3>
        <p className="text-sm text-[#9b9b9b]">Welcome to IN-GRES AI. Redirecting you to the chat workspace…</p>
      </div>
    );
  }

  return (
    <div>
      {error && (
        <div className="mb-5 rounded-xl border border-[#ef7777]/30 bg-[#ef7777]/10 px-4 py-3 text-sm text-[#f0a3a3]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Full name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
            placeholder="Anaya Sharma"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
            placeholder="you@example.com"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Password</label>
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
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Confirm password</label>
            <input
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50 focus:ring-2 focus:ring-[#65d8e8]/20"
              placeholder="••••••••"
            />
          </div>
        </div>

        {password && (
          <div>
            <div className="flex h-1.5 gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-full bg-white/10"
                  style={{ backgroundColor: i < strength ? STRENGTH_COLORS[strength] : undefined }}
                />
              ))}
            </div>
            <p className="mt-1 text-xs text-[#616162]">{STRENGTH_LABELS[strength]}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Preferred language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-[#111312]">
                  {l.englishName} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9b9b9b]">Institution (optional)</label>
            <input
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-[#e0e0d7] outline-none focus:border-[#65d8e8]/50"
              placeholder="University / Dept."
            />
          </div>
        </div>

        <label className="flex items-start gap-2 text-sm text-[#9b9b9b]">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-[#65d8e8]"
          />
          I agree to the Terms of Service and Privacy Policy
        </label>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e0e0d7] px-4 py-3 text-sm font-semibold text-[#080909] transition hover:bg-white disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Create account
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs uppercase tracking-wider text-[#616162]">OR</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <GoogleButton redirect="/chat" />

      <p className="mt-7 text-center text-sm text-[#9b9b9b]">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[#65d8e8] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
