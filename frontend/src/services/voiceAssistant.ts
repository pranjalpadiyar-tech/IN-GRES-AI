// -*- coding: utf-8 -*-
/**
 * IN-GRES AI Voice Assistant Engine
 * Provides robust Web Speech API integration:
 * 1. Speech-to-Text (STT) with Indian Language support (Hindi, Marathi, Gujarati, English, etc.)
 * 2. Text-to-Speech (TTS) with authentic voice pronunciation & markdown filtering
 */

export interface VoiceLanguage {
  code: string;       // BCP-47 tag (e.g. 'hi-IN')
  langCode: string;   // short code (e.g. 'hi')
  name: string;       // English name
  nativeName: string; // Native script name
}

export const SUPPORTED_VOICE_LANGUAGES: VoiceLanguage[] = [
  { code: 'hi-IN', langCode: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'en-IN', langCode: 'en', name: 'English (India)', nativeName: 'English' },
  { code: 'mr-IN', langCode: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu-IN', langCode: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'bn-IN', langCode: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'te-IN', langCode: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ta-IN', langCode: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'kn-IN', langCode: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'pa-IN', langCode: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
];

export interface SpeechRecognitionCallbacks {
  onStart?: () => void;
  onInterimResult?: (transcript: string) => void;
  onFinalResult?: (transcript: string) => void;
  onError?: (errorMessage: string, rawError?: any) => void;
  onEnd?: () => void;
}

class VoiceAssistantService {
  private recognition: any = null;
  private isRecognizing = false;
  private currentLanguage = 'hi-IN'; // Default to Hindi for authentic regional queries
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private currentSpeakingMessageId: string | null = null;

  constructor() {
    // Check if voice preferences exist in localStorage
    const savedVoiceLang = localStorage.getItem('ingres_voice_lang');
    if (savedVoiceLang) {
      this.currentLanguage = savedVoiceLang;
    }
  }

  // ================= SPEECH RECOGNITION (STT) =================

  public isSpeechRecognitionSupported(): boolean {
    return typeof window !== 'undefined' && Boolean(
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    );
  }

  public getVoiceLanguage(): string {
    return this.currentLanguage;
  }

  public setVoiceLanguage(langCode: string): void {
    const found = SUPPORTED_VOICE_LANGUAGES.find(
      (l) => l.code === langCode || l.langCode === langCode
    );
    if (found) {
      this.currentLanguage = found.code;
      localStorage.setItem('ingres_voice_lang', found.code);
    }
  }

  public startListening(callbacks: SpeechRecognitionCallbacks, overrideLang?: string): boolean {
    if (!this.isSpeechRecognitionSupported()) {
      callbacks.onError?.('इस ब्राउज़र में वॉइस असिस्टेंट उपलब्ध नहीं है। कृपया Google Chrome या Microsoft Edge का उपयोग करें।');
      return false;
    }

    // Stop active synthesis or previous recognition
    this.stopSpeaking();
    this.stopListening();

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    try {
      this.recognition = new SpeechRecognition();
      const targetLang = overrideLang || this.currentLanguage;
      this.recognition.lang = targetLang;
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;

      let finalAccumulated = '';

      this.recognition.onstart = () => {
        this.isRecognizing = true;
        callbacks.onStart?.();
      };

      this.recognition.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const transcript = item[0].transcript;
          if (item.isFinal) {
            finalAccumulated += (finalAccumulated ? ' ' : '') + transcript.trim();
          } else {
            interim += transcript;
          }
        }

        const currentLive = (finalAccumulated + (interim ? ' ' + interim : '')).trim();
        callbacks.onInterimResult?.(currentLive);

        if (finalAccumulated) {
          callbacks.onFinalResult?.(finalAccumulated.trim());
        }
      };

      this.recognition.onerror = (event: any) => {
        this.isRecognizing = false;
        let userMessage = 'वॉइस इनपुट में त्रुटि हुई। कृपया पुनः प्रयास करें।';
        if (event.error === 'not-allowed') {
          userMessage = 'माइक्रोफ़ोन की अनुमति अस्वीकृत है। कृपया अपने ब्राउज़र में माइक की अनुमति दें।';
        } else if (event.error === 'no-speech') {
          userMessage = 'कोई आवाज़ सुनाई नहीं दी। कृपया थोड़ा पास आकर दोबारा बोलें।';
        } else if (event.error === 'network') {
          userMessage = 'नेटवर्क त्रुटि: वॉइस सेवा से संपर्क नहीं हो सका।';
        } else if (event.error === 'aborted') {
          return; // Intentional stop
        }
        callbacks.onError?.(userMessage, event);
      };

      this.recognition.onend = () => {
        this.isRecognizing = false;
        callbacks.onEnd?.();
      };

      this.recognition.start();
      return true;
    } catch (err: any) {
      this.isRecognizing = false;
      callbacks.onError?.('वॉइस असिस्टेंट शुरू करने में समस्या आई: ' + (err.message || 'Error'));
      return false;
    }
  }

  public stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        // Ignore if already stopped
      }
      this.recognition = null;
    }
    this.isRecognizing = false;
  }

  public isListening(): boolean {
    return this.isRecognizing;
  }

  // ================= SPEECH SYNTHESIS (TTS) =================

  public isSpeechSynthesisSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public cleanMarkdownForSpeech(text: string): string {
    if (!text) return '';
    return text
      // Remove headers like ### or ##
      .replace(/#{1,6}\s*/g, '')
      // Remove markdown links [title](url) -> title
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // Remove markdown bold and italic markers
      .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
      // Remove backticks
      .replace(/`([^`]+)`/g, '$1')
      // Remove blockquotes >
      .replace(/^>\s*/gm, '')
      // Remove bullet dashes
      .replace(/^[-*+]\s+/gm, '')
      // Remove markdown table dividers
      .replace(/\|[-:\s|]+\|/g, ' ')
      .replace(/\|/g, ', ')
      // Expand common water units for spoken clarity
      .replace(/\bmbgl\b/gi, 'meters below ground level')
      .replace(/\bBCM\b/gi, 'Billion Cubic Meters')
      .replace(/\bham\b/gi, 'hectare meters')
      .replace(/\bCGWB\b/g, 'सी.जी.डब्ल्यू.बी.')
      .replace(/\bIN-GRES\b/gi, 'इन-ग्रेस')
      // Clean duplicate whitespace and newlines
      .replace(/\n{2,}/g, '. ')
      .replace(/\n/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  public detectTextLanguage(text: string): string {
    if (!text) return 'hi-IN';
    // Devanagari script (Hindi / Marathi)
    if (/[\u0900-\u097F]/.test(text)) {
      if (/(म्हणजे|काय|सांगा|कसे|आहे|नाही|पाणी|पातळी)/.test(text)) {
        return 'mr-IN';
      }
      return 'hi-IN';
    }
    // Gujarati script
    if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
    // Bengali script
    if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
    // Telugu script
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
    // Tamil script
    if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
    // Kannada script
    if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
    // Punjabi script
    if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
    return 'en-IN';
  }

  public speak(
    text: string,
    messageId?: string,
    forcedLang?: string,
    onStart?: () => void,
    onEnd?: () => void
  ): boolean {
    if (!this.isSpeechSynthesisSupported()) return false;

    this.stopSpeaking();

    const plainText = this.cleanMarkdownForSpeech(text);
    if (!plainText) return false;

    const lang = forcedLang || this.detectTextLanguage(text);
    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.lang = lang;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Pick matching voice if available
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      const prefix = lang.slice(0, 2).toLowerCase();
      const matchedVoice = voices.find(
        (v) => v.lang.toLowerCase().replace('_', '-').startsWith(prefix)
      );
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
    }

    utterance.onstart = () => {
      this.activeUtterance = utterance;
      this.currentSpeakingMessageId = messageId || null;
      onStart?.();
    };

    utterance.onend = () => {
      this.activeUtterance = null;
      this.currentSpeakingMessageId = null;
      onEnd?.();
    };

    utterance.onerror = () => {
      this.activeUtterance = null;
      this.currentSpeakingMessageId = null;
      onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
    return true;
  }

  public stopSpeaking(): void {
    if (this.isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
    this.activeUtterance = null;
    this.currentSpeakingMessageId = null;
  }

  public isSpeaking(): boolean {
    return (
      this.isSpeechSynthesisSupported() &&
      window.speechSynthesis.speaking &&
      this.activeUtterance !== null
    );
  }

  public getSpeakingMessageId(): string | null {
    return this.isSpeaking() ? this.currentSpeakingMessageId : null;
  }
}

export const voiceAssistant = new VoiceAssistantService();
export default voiceAssistant;
