"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Droplets } from "lucide-react";
import { useAuth } from "@/lib/client/AuthContext";

export default function LandingNav() {
  const [open, setOpen] = useState(false);
  const { user, loading } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-[#080909]/70 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#65d8e8]/15 text-[#65d8e8]">
            <Droplets className="h-4 w-4" />
          </span>
          <span className="font-serif text-lg font-medium tracking-tight text-[#f3f3ec]">IN-GRES AI</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm text-[#9b9b9b] md:flex">
          <Link href="/chat" className="transition hover:text-[#e0e0d7]">Chat</Link>
          <Link href="/analytics" className="transition hover:text-[#e0e0d7]">Analytics</Link>
          <Link href="/map" className="transition hover:text-[#e0e0d7]">Map</Link>
          <Link href="/documents" className="transition hover:text-[#e0e0d7]">Documents</Link>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {!loading && user ? (
            <Link
              href="/chat"
              className="rounded-full bg-[#e0e0d7] px-5 py-2 text-sm font-semibold text-[#080909] transition hover:bg-white"
            >
              Go to app
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-[#e0e0d7] transition hover:text-white">
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-[#e0e0d7] px-5 py-2 text-sm font-semibold text-[#080909] transition hover:bg-white"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-white/10 p-2 text-[#e0e0d7] md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="flex flex-col gap-1 border-t border-white/5 px-6 py-4 md:hidden">
          {["chat", "analytics", "map", "documents"].map((path) => (
            <Link
              key={path}
              href={`/${path}`}
              className="rounded-lg px-3 py-2 text-sm capitalize text-[#e0e0d7] hover:bg-white/5"
              onClick={() => setOpen(false)}
            >
              {path}
            </Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-white/5 pt-3">
            <Link
              href="/login"
              className="flex-1 rounded-lg border border-white/10 px-3 py-2 text-center text-sm text-[#e0e0d7]"
              onClick={() => setOpen(false)}
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="flex-1 rounded-lg bg-[#e0e0d7] px-3 py-2 text-center text-sm font-semibold text-[#080909]"
              onClick={() => setOpen(false)}
            >
              Create account
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
