import Link from "next/link";
import type { ReactNode } from "react";
import FluidBackground from "@/components/fluid/FluidBackground";
import { Droplets } from "lucide-react";

export default function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080909] px-4 py-10">
      <FluidBackground intensity={0.6} />
      <div className="relative z-10 w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#65d8e8]/15 text-[#65d8e8]">
            <Droplets className="h-4 w-4" />
          </span>
          <span className="font-serif text-xl font-medium tracking-tight text-[#f3f3ec]">IN-GRES AI</span>
        </Link>

        <div className="rounded-3xl border border-white/10 bg-[#111312]/80 p-8 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-xl">
          <h1 className="font-serif text-2xl font-medium text-[#f3f3ec]">{title}</h1>
          <p className="mt-1.5 text-sm text-[#9b9b9b]">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>

        <p className="mt-6 text-center text-xs text-[#616162]">
          By continuing you agree to IN-GRES AI&apos;s{" "}
          <Link href="/terms" className="underline hover:text-[#9b9b9b]">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-[#9b9b9b]">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
