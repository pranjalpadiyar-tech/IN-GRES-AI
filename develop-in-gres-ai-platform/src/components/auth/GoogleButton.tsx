"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client/apiClient";

export default function GoogleButton({ redirect = "/chat" }: { redirect?: string }) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | undefined>();

  useEffect(() => {
    api
      .get("/auth/google-status")
      .then((res) => {
        setConfigured(res.data.configured);
        setMessage(res.data.message);
      })
      .catch(() => setConfigured(false));
  }, []);

  if (configured === null) {
    return <div className="h-11 animate-pulse rounded-full bg-white/5" />;
  }

  if (!configured) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-3 text-center text-xs text-[#616162]">
        Google sign-in is not configured on this server. {message}
      </div>
    );
  }

  return (
    <a
      href={`/api/v1/auth/google?redirect=${encodeURIComponent(redirect)}`}
      className="flex w-full items-center justify-center gap-3 rounded-full border border-white/15 bg-white/[0.03] px-4 py-3 text-sm font-medium text-[#e0e0d7] transition hover:bg-white/10"
    >
      <svg className="h-4 w-4" viewBox="0 0 48 48">
        <path
          fill="#FFC107"
          d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z"
        />
        <path
          fill="#FF3D00"
          d="M6.3 14.7l6.6 4.8C14.7 15.9 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4c-7.4 0-13.8 4.1-17.1 10.1z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.5 0 10.4-1.9 14.1-5.1l-6.5-5.5C29.6 35 26.9 36 24 36c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.1 39.9 16 44 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.4l6.5 5.5C40.5 36.5 44 30.9 44 24c0-1.3-.1-2.7-.4-3.5z"
        />
      </svg>
      Continue with Google
    </a>
  );
}
