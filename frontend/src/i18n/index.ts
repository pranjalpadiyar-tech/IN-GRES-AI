import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

export interface LanguageMeta {
  code: string;
  name: string;
  nativeName: string;
  script: string;
  rtl?: boolean;
  speechInputSupported: boolean;
  speechOutputSupported: boolean;
}

export const INDIAN_LANGUAGES: LanguageMeta[] = [
  { code: 'en', name: 'English', nativeName: 'English', script: 'Latin', speechInputSupported: true, speechOutputSupported: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', speechInputSupported: true, speechOutputSupported: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', script: 'Bengali', speechInputSupported: true, speechOutputSupported: true },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', speechInputSupported: true, speechOutputSupported: true },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', script: 'Devanagari', speechInputSupported: true, speechOutputSupported: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', speechInputSupported: true, speechOutputSupported: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', script: 'Arabic-Persian', rtl: true, speechInputSupported: true, speechOutputSupported: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati', speechInputSupported: true, speechOutputSupported: true },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', speechInputSupported: true, speechOutputSupported: true },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia', speechInputSupported: false, speechOutputSupported: false },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam', speechInputSupported: true, speechOutputSupported: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', speechInputSupported: true, speechOutputSupported: false },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', script: 'Bengali-Assamese', speechInputSupported: false, speechOutputSupported: false },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', script: 'Devanagari', speechInputSupported: false, speechOutputSupported: false },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', script: 'Ol Chiki', speechInputSupported: false, speechOutputSupported: false },
  { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', script: 'Arabic-Persian', rtl: true, speechInputSupported: false, speechOutputSupported: false },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', script: 'Devanagari', speechInputSupported: true, speechOutputSupported: false },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', script: 'Devanagari', speechInputSupported: false, speechOutputSupported: false },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', script: 'Arabic-Persian', rtl: true, speechInputSupported: false, speechOutputSupported: false },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', script: 'Devanagari', speechInputSupported: false, speechOutputSupported: false },
  { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', script: 'Meitei Mayek', speechInputSupported: false, speechOutputSupported: false },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', script: 'Devanagari', speechInputSupported: false, speechOutputSupported: false },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Devanagari', speechInputSupported: false, speechOutputSupported: false },
];

const enTranslations = {
  app_name: 'INGRES Virtual Assistant',
  tagline: 'Official Groundwater Intelligence Virtual Assistant',
  subtitle: 'Reliable, human-centered groundwater resources information powered by the Central Ground Water Board (CGWB) & IN-GRES.',
  nav: {
    new_chat: 'New Conversation',
    search_chats: 'Search conversations...',
    analytics: 'Groundwater Analytics',
    gis_map: 'Interactive GIS Map',
    documents: 'Document Library',
    summarizer: 'PDF Summarizer',
    settings: 'Settings',
    admin_panel: 'Admin Console',
    logout: 'Sign Out',
    login: 'Sign In',
    signup: 'Create Account',
  },
  chat: {
    welcome_title: 'Hello! Welcome to INGRES Assistant.',
    welcome_subtitle: "I'm here to help you find information and understand INGRES services. What would you like to know?",
    empty_state: 'Start a conversation. You can ask me anything related to INGRES.',
    loading_state: 'Looking for relevant information...',
    unknown_answer: "I couldn't find enough reliable information to answer that question. Try rephrasing it or asking something more specific.",
    suggested_title: 'Suggested Inquiries',
    input_placeholder: 'Ask about groundwater trends, aquifers, recharge, or state data...',
    send: 'Send message',
    stop: 'Stop response',
    copy: 'Copy',
    copied: 'Copied!',
    regenerate: 'Regenerate',
    sources: 'Verified CGWB Sources',
    follow_ups: 'Suggested follow-up questions',
  },
  common: {
    loading: 'Loading...',
    save: 'Save changes',
    cancel: 'Cancel',
    delete: 'Delete',
    confirm_delete: 'Are you sure you want to delete this conversation? This action cannot be undone.',
    error: 'An unexpected error occurred.',
  }
};

const hiTranslations = {
  app_name: 'INGRES वर्चुअल सहायक',
  tagline: 'आधिकारिक भूजल सूचना सहायक',
  subtitle: 'केंद्रीय भूजल बोर्ड (CGWB) और IN-GRES द्वारा संचालित प्रामाणिक भूजल संसाधन सूचना पोर्टल।',
  nav: {
    new_chat: 'नई बातचीत',
    search_chats: 'बातचीत खोजें...',
    analytics: 'भूजल विश्लेषण',
    gis_map: 'इंटरैक्टिव भूजल मानचित्र',
    documents: 'दस्तावेज़ लाइब्रेरी',
    summarizer: 'पीडीएफ सारांशकर्ता',
    settings: 'सेटिंग्स',
    admin_panel: 'व्यवस्थापक कंसोल',
    logout: 'साइन आउट',
    login: 'साइन इन करें',
    signup: 'खाता बनाएं',
  },
  chat: {
    welcome_title: 'नमस्ते! INGRES सहायक में आपका स्वागत है।',
    welcome_subtitle: 'मैं आपको जानकारी खोजने और INGRES सेवाओं को समझने में सहायता के लिए यहाँ हूँ। आप क्या जानना चाहेंगे?',
    empty_state: 'बातचीत शुरू करें। आप INGRES से संबंधित कुछ भी पूछ सकते हैं।',
    loading_state: 'प्रासंगिक जानकारी खोजी जा रही है...',
    unknown_answer: 'मुझे इस प्रश्न का उत्तर देने के लिए पर्याप्त विश्वसनीय जानकारी नहीं मिली। कृपया पुनः प्रयास करें।',
    suggested_title: 'सुझाए गए प्रश्न',
    input_placeholder: 'भूजल प्रवृत्तियों, जलभृत, पुनर्भरण या राज्यवार स्थिति के बारे में पूछें...',
    send: 'संदेश भेजें',
    stop: 'रोकें',
    copy: 'कॉपी करें',
    copied: 'कॉपी हो गया!',
    regenerate: 'पुनः उत्पन्न करें',
    sources: 'प्रमाणित CGWB स्रोत',
    follow_ups: 'संबंधित प्रश्न',
  },
  common: {
    loading: 'लोड हो रहा है...',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    delete: 'हटाएं',
    confirm_delete: 'क्या आप वाकई इस बातचीत को हटाना चाहते हैं?',
    error: 'कोई त्रुटि हुई। कृपया पुनः प्रयास करें।',
  }
};

const urTranslations = {
  app_name: 'INGRES ورچوئل اسسٹنٹ',
  tagline: 'سرکاری زیر زمین پانی انٹیلی جنس معاون',
  subtitle: 'سینٹرل گراؤنڈ واٹر بورڈ (CGWB) سے تصدیق شدہ سائنسی معلومات۔',
  nav: {
    new_chat: 'نئی گفتگو',
    search_chats: 'گفتگو تلاش کریں...',
    analytics: 'زیر زمین پانی کے تجزیات',
    gis_map: 'انٹرایکٹو نقشہ',
    documents: 'دستاویزات کی لائبریری',
    summarizer: 'پی ڈی ایف خلاصہ کار',
    settings: 'ترتیبات',
    admin_panel: 'ایڈمن کنسول',
    logout: 'لاگ آؤٹ',
    login: 'لاگ ان کریں',
    signup: 'اکاؤنٹ بنائیں',
  },
  chat: {
    welcome_title: 'خوش آمدید! INGRES اسسٹنٹ میں آپ کا خیر مقدم ہے۔',
    welcome_subtitle: 'میں معلومات تلاش کرنے اور INGRES خدمات کو سمجھنے میں آپ کی مدد کے لیے حاضر ہوں۔ آپ کیا جاننا چاہیں گے؟',
    empty_state: 'گفتگو شروع کریں۔ آپ INGRES سے متعلق کچھ بھی پوچھ سکتے ہیں۔',
    loading_state: 'متعلقہ معلومات تلاش کی جا رہی ہیں...',
    unknown_answer: 'مجھے اس سوال کا جواب دینے کے لیے کافی معتبر معلومات نہیں مل سکیں۔',
    suggested_title: 'تجویز کردہ سوالات',
    input_placeholder: 'زیر زمین پانی کے بارے میں سوال پوچھیں...',
    send: 'ارسال کریں',
    stop: 'روکیں',
    copy: 'کاپی کریں',
    copied: 'کاپی ہو گیا!',
    regenerate: 'دوبارہ تیار کریں',
    sources: 'تصدیق شدہ سائنسی ذرائع',
    follow_ups: 'متعلقہ سوالات',
  },
  common: {
    loading: 'لوڈ ہو رہا ہے...',
    save: 'محفوظ کریں',
    cancel: 'منسوخ کریں',
    delete: 'حذف کریں',
    confirm_delete: 'کیا آپ واقعی اس گفتگو کو حذف کرنا چاہتے ہیں؟',
    error: 'کوئی غلطی واقع ہوئی ہے۔',
  }
};

const resources: Record<string, any> = {
  en: { translation: enTranslations },
  hi: { translation: hiTranslations },
  ur: { translation: urTranslations },
};

INDIAN_LANGUAGES.forEach((lang) => {
  if (!resources[lang.code]) {
    resources[lang.code] = {
      translation: {
        ...enTranslations,
        app_name: 'INGRES Assistant',
        chat: {
          ...enTranslations.chat,
          welcome_title: `${lang.nativeName} | INGRES Assistant`,
          welcome_subtitle: `I'm here to help you find information and understand INGRES services in ${lang.nativeName}.`,
        }
      }
    };
  }
});

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

i18n.on('languageChanged', (lng) => {
  const langMeta = INDIAN_LANGUAGES.find((l) => l.code === lng);
  if (langMeta?.rtl) {
    document.documentElement.setAttribute('dir', 'rtl');
  } else {
    document.documentElement.setAttribute('dir', 'ltr');
  }
});

export default i18n;
