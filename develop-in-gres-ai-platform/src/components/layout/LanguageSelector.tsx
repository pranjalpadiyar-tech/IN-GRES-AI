"use client";

import { useState, useRef, useEffect } from "react";
import { Languages, Check } from "lucide-react";
import { LANGUAGES } from "@/lib/i18n/languages";
import { useI18n } from "@/lib/client/I18nContext";

export default function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[#9b9b9b] transition hover:bg-white/10 ${compact ? "" : "sm:text-sm"}`}
        title="Change language"
      >
        <Languages className="h-3.5 w-3.5" />
        {current.nativeName}
      </button>

      {open && (
        <div className="absolute bottom-full right-0 z-40 mb-2 max-h-80 w-64 overflow-y-auto rounded-2xl border border-white/10 bg-[#191b19] p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => {
                setLang(l.code);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#e0e0d7] transition hover:bg-white/5"
            >
              <span>
                {l.nativeName} <span className="text-[#616162]">· {l.englishName}</span>
                {l.chat === "best-effort" && (
                  <span className="ml-1.5 rounded-full bg-[#e7b66b]/15 px-1.5 py-0.5 text-[9px] font-medium uppercase text-[#e7b66b]">
                    Best effort
                  </span>
                )}
              </span>
              {l.code === lang && <Check className="h-4 w-4 text-[#65d8e8]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
