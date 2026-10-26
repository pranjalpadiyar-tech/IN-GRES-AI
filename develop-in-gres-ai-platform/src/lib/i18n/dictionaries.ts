// Translation dictionaries for IN-GRES AI UI strings.
// English and Hindi are fully translated. Other Eighth-Schedule languages
// currently ship a partial dictionary (core navigation + auth) and fall back
// to English for any missing key, as disclosed in the language selector.

export type Dict = Record<string, string>;

const en: Dict = {
  appName: "IN-GRES AI",
  tagline: "Understand the Water Beneath India.",
  heroSub:
    "An intelligent groundwater assistant for exploring water resources, understanding historical trends, and discovering verified scientific information.",
  exploreGroundwater: "Explore Groundwater",
  talkToIngres: "Talk to IN-GRES AI",
  statusBadge: "AI-POWERED GROUNDWATER RESEARCH",
  newChat: "New Chat",
  searchChats: "Search chats",
  recent: "Recent",
  pinned: "Pinned",
  analytics: "Groundwater Analytics",
  map: "Interactive Map",
  documents: "Document Library",
  pdfSummarizer: "PDF Summarizer",
  savedReports: "Saved Reports",
  settings: "Settings",
  signIn: "Sign In",
  signUp: "Create account",
  welcomeBack: "Welcome back",
  email: "Email address",
  password: "Password",
  confirmPassword: "Confirm password",
  rememberMe: "Remember me",
  forgotPassword: "Forgot password?",
  continueWithGoogle: "Continue with Google",
  or: "OR",
  noAccount: "Don't have an account?",
  haveAccount: "Already have an account?",
  fullName: "Full name",
  language: "Preferred language",
  institution: "Institution / organization (optional)",
  agreeTerms: "I agree to the Terms of Service and Privacy Policy",
  createAccount: "Create account",
  welcomeMessage: "Hello! I'm IN-GRES AI, your intelligent groundwater research assistant.",
  send: "Send",
  stopGenerating: "Stop generating",
  regenerate: "Regenerate",
  copy: "Copy",
  sources: "Sources",
  followUpQuestions: "Follow-up questions",
  dashboard: "Dashboard",
  profile: "Profile",
  signOut: "Sign out",
  admin: "Admin",
};

const hi: Dict = {
  appName: "IN-GRES AI",
  tagline: "भारत के भूजल को समझिए।",
  heroSub:
    "जल संसाधनों को जानने, ऐतिहासिक रुझानों को समझने और सत्यापित वैज्ञानिक जानकारी खोजने के लिए एक बुद्धिमान भूजल सहायक।",
  exploreGroundwater: "भूजल जानकारी देखें",
  talkToIngres: "IN-GRES AI से बात करें",
  statusBadge: "एआई-संचालित भूजल अनुसंधान",
  newChat: "नई बातचीत",
  searchChats: "बातचीत खोजें",
  recent: "हाल की",
  pinned: "पिन की गई",
  analytics: "भूजल विश्लेषण",
  map: "इंटरैक्टिव मानचित्र",
  documents: "दस्तावेज़ लाइब्रेरी",
  pdfSummarizer: "पीडीएफ सारांश",
  savedReports: "सहेजी गई रिपोर्ट",
  settings: "सेटिंग्स",
  signIn: "साइन इन करें",
  signUp: "खाता बनाएं",
  welcomeBack: "वापसी पर स्वागत है",
  email: "ईमेल पता",
  password: "पासवर्ड",
  confirmPassword: "पासवर्ड की पुष्टि करें",
  rememberMe: "मुझे याद रखें",
  forgotPassword: "पासवर्ड भूल गए?",
  continueWithGoogle: "Google से जारी रखें",
  or: "या",
  noAccount: "खाता नहीं है?",
  haveAccount: "पहले से ही खाता है?",
  fullName: "पूरा नाम",
  language: "पसंदीदा भाषा",
  institution: "संस्था / संगठन (वैकल्पिक)",
  agreeTerms: "मैं सेवा की शर्तों और गोपनीयता नीति से सहमत हूं",
  createAccount: "खाता बनाएं",
  welcomeMessage: "नमस्ते! मैं IN-GRES AI हूं, आपका बुद्धिमान भूजल अनुसंधान सहायक।",
  send: "भेजें",
  stopGenerating: "उत्पन्न करना रोकें",
  regenerate: "फिर से उत्पन्न करें",
  copy: "कॉपी करें",
  sources: "स्रोत",
  followUpQuestions: "अनुवर्ती प्रश्न",
  dashboard: "डैशबोर्ड",
  profile: "प्रोफ़ाइल",
  signOut: "साइन आउट",
  admin: "एडमिन",
};

// Partial dictionaries: only the most common nav/auth strings are localized;
// everything else falls back to English automatically.
const partial = (overrides: Dict): Dict => overrides;

const dictionaries: Record<string, Dict> = {
  en,
  hi,
  as: partial({ appName: "IN-GRES AI", signIn: "ছিং ইন কৰক", signUp: "একাউণ্ট খুলক", settings: "ছেটিং" }),
  bn: partial({ appName: "IN-GRES AI", signIn: "সাইন ইন করুন", signUp: "অ্যাকাউন্ট তৈরি করুন", settings: "সেটিংস" }),
  brx: partial({ appName: "IN-GRES AI" }),
  doi: partial({ appName: "IN-GRES AI" }),
  gu: partial({ appName: "IN-GRES AI", signIn: "સાઇન ઇન કરો", signUp: "ખાતું બનાવો", settings: "સેટિંગ્સ" }),
  kn: partial({ appName: "IN-GRES AI", signIn: "ಸೈನ್ ಇನ್ ಮಾಡಿ", signUp: "ಖಾತೆ ರಚಿಸಿ", settings: "ಸಂಯೋಜನೆಗಳು" }),
  ks: partial({ appName: "IN-GRES AI" }),
  kok: partial({ appName: "IN-GRES AI" }),
  mai: partial({ appName: "IN-GRES AI" }),
  ml: partial({ appName: "IN-GRES AI", signIn: "സൈൻ ഇൻ ചെയ്യുക", signUp: "അക്കൗണ്ട് സൃഷ്ടിക്കുക", settings: "ക്രമീകരണങ്ങൾ" }),
  mni: partial({ appName: "IN-GRES AI" }),
  mr: partial({ appName: "IN-GRES AI", signIn: "साइन इन करा", signUp: "खाते तयार करा", settings: "सेटिंग्ज" }),
  ne: partial({ appName: "IN-GRES AI", signIn: "साइन इन गर्नुहोस्", signUp: "खाता खोल्नुहोस्", settings: "सेटिङहरू" }),
  or: partial({ appName: "IN-GRES AI" }),
  pa: partial({ appName: "IN-GRES AI", signIn: "ਸਾਈਨ ਇਨ ਕਰੋ", signUp: "ਖਾਤਾ ਬਣਾਓ", settings: "ਸੈਟਿੰਗਾਂ" }),
  sa: partial({ appName: "IN-GRES AI" }),
  sat: partial({ appName: "IN-GRES AI" }),
  sd: partial({ appName: "IN-GRES AI" }),
  ta: partial({ appName: "IN-GRES AI", signIn: "உள்நுழைக", signUp: "கணக்கு உருவாக்கவும்", settings: "அமைப்புகள்" }),
  te: partial({ appName: "IN-GRES AI", signIn: "సైన్ ఇన్ చేయండి", signUp: "ఖాతా సృష్టించండి", settings: "సెట్టింగ్‌లు" }),
  ur: partial({ appName: "IN-GRES AI", signIn: "سائن ان کریں", signUp: "اکاؤنٹ بنائیں", settings: "ترتیبات" }),
};

export function translate(lang: string, key: string): string {
  return dictionaries[lang]?.[key] ?? en[key] ?? key;
}

export function getDictionary(lang: string): Dict {
  return { ...en, ...(dictionaries[lang] ?? {}) };
}
