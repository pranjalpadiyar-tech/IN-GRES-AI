// Capability registry for IN-GRES AI's multilingual support.
// Per the Eighth Schedule of the Indian Constitution, plus English.
// `ui`: interface strings translated (true = full dictionary available)
// `chat`: whether the AI assistant can converse / respond in this language
// `voice`: speech input/output capability, dependent on configured provider

export type LanguageCapability = {
  code: string;
  englishName: string;
  nativeName: string;
  rtl?: boolean;
  ui: "full" | "partial";
  chat: "supported" | "best-effort";
  voice: "supported" | "unsupported";
};

export const LANGUAGES: LanguageCapability[] = [
  { code: "en", englishName: "English", nativeName: "English", ui: "full", chat: "supported", voice: "supported" },
  { code: "hi", englishName: "Hindi", nativeName: "हिन्दी", ui: "full", chat: "supported", voice: "supported" },
  { code: "as", englishName: "Assamese", nativeName: "অসমীয়া", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "bn", englishName: "Bengali", nativeName: "বাংলা", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "brx", englishName: "Bodo", nativeName: "बड़ो", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "doi", englishName: "Dogri", nativeName: "डोगरी", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "gu", englishName: "Gujarati", nativeName: "ગુજરાતી", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "kn", englishName: "Kannada", nativeName: "ಕನ್ನಡ", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "ks", englishName: "Kashmiri", nativeName: "کٲشُر", rtl: true, ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "kok", englishName: "Konkani", nativeName: "कोंकणी", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "mai", englishName: "Maithili", nativeName: "मैथिली", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "ml", englishName: "Malayalam", nativeName: "മലയാളം", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "mni", englishName: "Manipuri (Meitei)", nativeName: "ꯃꯤꯇꯩꯂꯣꯟ", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "mr", englishName: "Marathi", nativeName: "मराठी", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "ne", englishName: "Nepali", nativeName: "नेपाली", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "or", englishName: "Odia", nativeName: "ଓଡ଼ିଆ", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "pa", englishName: "Punjabi", nativeName: "ਪੰਜਾਬੀ", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "sa", englishName: "Sanskrit", nativeName: "संस्कृतम्", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "sat", englishName: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "sd", englishName: "Sindhi", nativeName: "سنڌي", rtl: true, ui: "partial", chat: "best-effort", voice: "unsupported" },
  { code: "ta", englishName: "Tamil", nativeName: "தமிழ்", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "te", englishName: "Telugu", nativeName: "తెలుగు", ui: "partial", chat: "best-effort", voice: "supported" },
  { code: "ur", englishName: "Urdu", nativeName: "اردو", rtl: true, ui: "partial", chat: "best-effort", voice: "supported" },
];

export function getLanguage(code: string): LanguageCapability {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function isRtl(code: string): boolean {
  return Boolean(getLanguage(code).rtl);
}
