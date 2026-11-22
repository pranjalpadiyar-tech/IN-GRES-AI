import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Send,
  Square,
  Mic,
  MicOff,
  Paperclip,
  Loader2,
  Volume2,
  VolumeX,
  X,
  ChevronDown,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { api } from '../../services/api';
import { voiceAssistant, SUPPORTED_VOICE_LANGUAGES, VoiceLanguage } from '../../services/voiceAssistant';

export const ChatComposer: React.FC = () => {
  const { i18n } = useTranslation();
  const { messages, sendMessage, generating, stopGeneration } = useChat();
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [uploading, setUploading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceLang, setVoiceLang] = useState<string>(() => {
    return voiceAssistant.getVoiceLanguage() || 'hi-IN';
  });
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const silenceTimerRef = useRef<any>(null);
  const autoSpeakTriggeredRef = useRef(false);

  // Auto-resize textarea height smoothly
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  // Clean up silence timer on unmount
  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      voiceAssistant.stopListening();
    };
  }, []);

  // Sync voice assistant language if user changes UI language
  useEffect(() => {
    if (i18n.language && i18n.language !== 'en') {
      const match = SUPPORTED_VOICE_LANGUAGES.find((l) => l.langCode === i18n.language);
      if (match) {
        setVoiceLang(match.code);
        voiceAssistant.setVoiceLanguage(match.code);
      }
    }
  }, [i18n.language]);

  // Auto-Speak Answer when generation finishes
  useEffect(() => {
    if (!generating && autoSpeakTriggeredRef.current && autoSpeak) {
      autoSpeakTriggeredRef.current = false;
      if (messages.length > 0) {
        const lastMsg = messages[messages.length - 1];
        if (lastMsg.role === 'assistant' && lastMsg.content) {
          setTimeout(() => {
            voiceAssistant.speak(lastMsg.content, lastMsg.id);
          }, 350);
        }
      }
    }
  }, [generating, messages, autoSpeak]);

  const handleVoiceSend = (queryToSend: string) => {
    const text = queryToSend.trim();
    if (!text || generating) return;

    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    voiceAssistant.stopListening();
    setIsListening(false);
    setLiveTranscript('');
    setVoiceError(null);

    autoSpeakTriggeredRef.current = autoSpeak;
    const effectiveLang = voiceLang.split('-')[0];
    sendMessage(text, effectiveLang);

    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const toggleSpeech = () => {
    if (isListening) {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      voiceAssistant.stopListening();
      setIsListening(false);
      return;
    }

    setVoiceError(null);
    setLiveTranscript('');

    const started = voiceAssistant.startListening(
      {
        onStart: () => {
          setIsListening(true);
          setVoiceError(null);
        },
        onInterimResult: (transcript) => {
          setLiveTranscript(transcript);
          setInput(transcript);
        },
        onFinalResult: (transcript) => {
          setLiveTranscript(transcript);
          setInput(transcript);

          // Auto-send 1.8 seconds after speech completes if not typing manually
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            if (transcript.trim()) {
              handleVoiceSend(transcript);
            }
          }, 1800);
        },
        onError: (errorMessage) => {
          setIsListening(false);
          setVoiceError(errorMessage);
        },
        onEnd: () => {
          setIsListening(false);
        },
      },
      voiceLang
    );

    if (!started) {
      setIsListening(false);
    }
  };

  const handleSelectVoiceLang = (lang: VoiceLanguage) => {
    setVoiceLang(lang.code);
    voiceAssistant.setVoiceLanguage(lang.code);
    setShowLangMenu(false);

    // If currently listening, restart with new language
    if (isListening) {
      voiceAssistant.stopListening();
      setTimeout(() => {
        toggleSpeech();
      }, 150);
    }
  };

  const handleSend = () => {
    if (!input.trim() || generating) return;
    if (isListening) {
      voiceAssistant.stopListening();
      setIsListening(false);
    }
    const effectiveLang = voiceLang.split('-')[0] || i18n.language || 'en';
    sendMessage(input.trim(), effectiveLang);
    setInput('');
    setLiveTranscript('');
    setVoiceError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.pdf')) {
      alert('Only PDF reports are supported at this time.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name.replace('.pdf', ''));

    setUploading(true);
    try {
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setInput((prev) =>
        prev
          ? `${prev}\n[Referencing uploaded report: ${file.name}]`
          : `Can you summarize the findings in ${file.name}?`
      );
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload document. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const currentLangObj =
    SUPPORTED_VOICE_LANGUAGES.find((l) => l.code === voiceLang) ||
    SUPPORTED_VOICE_LANGUAGES[0];

  return (
    <div className="w-full relative">
      {/* Voice Error Notification Banner */}
      {voiceError && (
        <div className="mb-2 p-2.5 rounded-xl border border-red-500/30 bg-red-950/70 backdrop-blur-md flex items-center justify-between text-xs text-red-200 animate-fade-in shadow-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{voiceError}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={toggleSpeech}
              className="px-2 py-0.5 rounded-md bg-red-600/50 hover:bg-red-600/80 text-[11px] font-medium transition-colors"
            >
              दोबारा बोलें (Retry)
            </button>
            <button
              onClick={() => setVoiceError(null)}
              className="p-1 hover:text-white"
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Active Voice Assistant Pod (Expanded while listening) */}
      {isListening && (
        <div className="mb-3 p-3.5 rounded-2xl border border-[#65d8e8]/30 bg-[#0d1211]/95 backdrop-blur-2xl shadow-[0_4px_24px_rgba(101,216,232,0.15)] animate-fade-down">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2.5">
              {/* Pulsing Mic Badge with Live Sound Wave */}
              <div className="w-7 h-7 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 animate-pulse">
                <Mic className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#f3f3ec]">
                    सुन रहा हूँ... बोलिए (Listening)
                  </span>
                  {/* Dynamic Sound Waveform Bars */}
                  <div className="flex items-center gap-0.5 h-3">
                    <span className="w-0.5 h-2 bg-[#65d8e8] rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-0.5 h-3 bg-[#65d8e8] rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-0.5 h-3.5 bg-[#65d8e8] rounded-full animate-bounce" />
                    <span className="w-0.5 h-2.5 bg-[#65d8e8] rounded-full animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-0.5 h-1.5 bg-[#65d8e8] rounded-full animate-bounce [animation-delay:-0.1s]" />
                  </div>
                </div>
                <span className="text-[10px] text-[#9b9b9b]">
                  Language: <strong className="text-[#65d8e8]">{currentLangObj.nativeName} ({currentLangObj.name})</strong>
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5">
              {/* Auto-Speak Answer Toggle */}
              <button
                type="button"
                onClick={() => setAutoSpeak(!autoSpeak)}
                className={`px-2 py-1 rounded-full text-[10px] font-medium flex items-center gap-1 border transition-all ${
                  autoSpeak
                    ? 'border-[#65d8e8]/30 bg-[#65d8e8]/15 text-[#65d8e8]'
                    : 'border-white/10 bg-white/5 text-[#9b9b9b]'
                }`}
                title={autoSpeak ? 'Auto-speak answer enabled' : 'Auto-speak answer disabled'}
              >
                {autoSpeak ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                <span className="hidden sm:inline">उत्तर बोलकर बताएं</span>
              </button>

              {/* Stop & Send Button */}
              <button
                type="button"
                onClick={() => handleVoiceSend(input || liveTranscript)}
                disabled={!input.trim() && !liveTranscript.trim()}
                className="btn-tactile-aqua px-3 py-1 text-xs rounded-full gap-1"
                title="Send recognized speech"
              >
                <Send className="w-3 h-3" />
                <span>भेजें</span>
              </button>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={() => {
                  voiceAssistant.stopListening();
                  setIsListening(false);
                  setLiveTranscript('');
                  setInput('');
                }}
                className="btn-tactile-icon h-7 w-7 rounded-full text-[#9b9b9b] hover:text-white"
                title="Cancel Voice Input"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Live Real-Time Transcript Display */}
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-sm text-[#e0e0d7] min-h-[40px] flex items-center">
            {liveTranscript || input ? (
              <p className="leading-relaxed">
                {liveTranscript || input}
                <span className="inline-block w-1.5 h-3.5 bg-[#65d8e8] animate-pulse ml-1 align-middle" />
              </p>
            ) : (
              <span className="text-xs text-[#616162] italic">
                जैसे: "भूजल पुनर्भरण क्या है?", "इंदौर में जलस्तर कितना है?" या "Explain in Hindi"...
              </span>
            )}
          </div>
        </div>
      )}

      {/* Floating Glassmorphic Input Pod */}
      <div className="relative rounded-2xl sm:rounded-3xl border border-white/10 bg-[#111312]/90 backdrop-blur-xl p-3 shadow-floating transition-all focus-within:border-[#65d8e8]/50 focus-within:ring-2 focus-within:ring-[#65d8e8]/20">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isListening
              ? 'आवाज़ रिकॉर्ड हो रही है... बोलिए...'
              : 'Ask a question in Hindi or English (बोलकर या लिखकर पूछें)...'
          }
          rows={1}
          className="w-full bg-transparent text-sm text-[#e0e0d7] placeholder:text-[#616162] outline-none resize-none leading-relaxed px-2 py-1 max-h-40 scrollbar-thin"
        />

        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div className="flex items-center gap-1.5">
            {/* File Attachment */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".pdf"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn-tactile-icon h-8 w-8 rounded-full"
              title="Upload PDF document"
              aria-label="Upload PDF document"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#65d8e8]" />
              ) : (
                <Paperclip className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Voice Assistant Mic Button with Status Badge */}
            <div className="relative inline-flex items-center">
              <button
                type="button"
                onClick={toggleSpeech}
                className={`btn-tactile-icon h-8 px-2.5 rounded-full flex items-center gap-1.5 transition-all ${
                  isListening
                    ? '!text-red-400 !bg-red-500/20 !border-red-500/40 shadow-[0_0_12px_rgba(239,68,68,0.4)] animate-pulse'
                    : 'hover:text-[#65d8e8]'
                }`}
                title={isListening ? 'Stop listening (सुनना बंद करें)' : `Voice Assistant (${currentLangObj.nativeName})`}
                aria-label={isListening ? 'Stop Voice Input' : 'Start Voice Input'}
              >
                {isListening ? (
                  <MicOff className="w-3.5 h-3.5 text-red-400" />
                ) : (
                  <Mic className="w-3.5 h-3.5 text-[#65d8e8]" />
                )}
                <span className="text-[11px] font-medium hidden sm:inline">
                  {isListening ? 'सुन रहा हूँ...' : currentLangObj.nativeName}
                </span>
              </button>

              {/* Language Selector Chevron */}
              <button
                type="button"
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="h-8 px-1 text-[#9b9b9b] hover:text-[#f3f3ec] rounded-r-full -ml-1"
                title="Change Voice Language (भाषा बदलें)"
              >
                <ChevronDown className="w-3 h-3" />
              </button>

              {/* Voice Language Dropdown Menu */}
              {showLangMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowLangMenu(false)}
                  />
                  <div className="absolute left-0 bottom-full mb-2 w-52 rounded-2xl border border-white/10 bg-[#111312]/95 backdrop-blur-xl shadow-2xl p-1.5 z-50 animate-fade-in">
                    <div className="px-2.5 py-1.5 border-b border-white/10 mb-1">
                      <span className="text-[11px] font-semibold text-[#65d8e8]">
                        वॉइस इनपुट भाषा (Voice Language)
                      </span>
                    </div>
                    <div className="max-h-48 overflow-y-auto scrollbar-thin space-y-0.5">
                      {SUPPORTED_VOICE_LANGUAGES.map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => handleSelectVoiceLang(l)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                            voiceLang === l.code
                              ? 'bg-white/10 text-[#65d8e8] font-bold'
                              : 'text-[#e0e0d7] hover:bg-white/5'
                          }`}
                        >
                          <span>{l.nativeName}</span>
                          <span className="text-[10px] text-[#9b9b9b]">{l.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Quick Voice Assistant Mode Badge */}
            <span className="text-[10px] text-[#616162] hidden md:inline-flex items-center gap-1 font-mono">
              <Sparkles className="w-2.5 h-2.5 text-[#65d8e8]" />
              <span>Voice AI Active</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {generating ? (
              <button
                type="button"
                onClick={stopGeneration}
                className="relative inline-flex items-center justify-center select-none font-medium h-8 w-8 rounded-full bg-gradient-to-b from-red-500 to-red-700 text-white border border-red-400/30 shadow-[0_1px_3px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-95 transition-all"
                title="Stop response generation"
                aria-label="Stop response generation"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim()}
                className="btn-tactile-aqua h-8 w-8 rounded-full p-0 !gap-0"
                title="Send inquiry"
                aria-label="Send inquiry"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grounding Disclaimer */}
      <p className="text-[11px] text-[#616162] text-center mt-2.5 leading-tight font-sans">
        IN-GRES AI provides grounded hydrogeological intelligence. Always verify statutory decisions with official CGWB bulletins.
      </p>
    </div>
  );
};

export default ChatComposer;
