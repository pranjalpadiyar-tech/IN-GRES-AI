"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Settings, LogOut, ShieldCheck, ChevronUp } from "lucide-react";
import { useAuth } from "@/lib/client/AuthContext";

export default function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="relative" ref={ref}>
      {open && (
        <div className="absolute bottom-full left-0 mb-2 w-64 rounded-2xl border border-white/10 bg-[#191b19] p-2 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
          <div className="border-b border-white/5 px-3 py-2.5">
            <p className="truncate text-sm font-medium text-[#e0e0d7]">{user.name}</p>
            <p className="truncate text-xs text-[#616162]">{user.email}</p>
          </div>
          <div className="py-1">
            <MenuLink href="/profile" icon={User} label="Profile" onClick={() => setOpen(false)} />
            <MenuLink href="/settings" icon={Settings} label="Settings" onClick={() => setOpen(false)} />
            {(user.role === "admin" || user.role === "super_admin") && (
              <MenuLink href="/admin" icon={ShieldCheck} label="Admin dashboard" onClick={() => setOpen(false)} />
            )}
          </div>
          <div className="border-t border-white/5 pt-1">
            <button
              onClick={async () => {
                setOpen(false);
                await logout();
                router.push("/login");
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#ef7777] transition hover:bg-white/5"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/5"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#65d8e8]/20 text-xs font-semibold text-[#65d8e8]">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-[#e0e0d7]">{user.name}</span>
          <span className="block truncate text-xs capitalize text-[#616162]">{user.role.replace("_", " ")}</span>
        </span>
        <ChevronUp className={`h-3.5 w-3.5 text-[#616162] transition ${open ? "" : "rotate-180"}`} />
      </button>
    </div>
  );
}

function MenuLink({
  href,
  icon: Icon,
  label,
  onClick,
}: {
  href: string;
  icon: typeof User;
  label: string;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#e0e0d7] transition hover:bg-white/5"
    >
      <Icon className="h-4 w-4 text-[#9b9b9b]" />
      {label}
    </Link>
  );
}
