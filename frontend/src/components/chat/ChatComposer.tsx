import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Send,
  Square,
  Mic,
  MicOff,
  Paperclip,
  Loader2,
  Info,
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { api } from '../../services/api';

export const ChatComposer: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { sendMessage, generating, stopGeneration } = useChat();
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-resize textarea height smoothly
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  // Speech Recognition setup (Voice Input)
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [i18n.language]);

  const toggleSpeech = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-IN';
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        console.error('Speech recognition error', e);
      }
    }
  };

  const handleSend = () => {
    if (!input.trim() || generating) return;
    sendMessage(input.trim(), i18n.language);
    setInput('');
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

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Please upload a PDF document.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      sendMessage(
        `Please summarize the uploaded groundwater report: "${res.data.title}" and highlight key findings and recommendations.`,
        i18n.language
      );
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload and process PDF');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="p-4 bg-ocean-surface/90 backdrop-blur-md max-w-4xl mx-auto w-full">
      <div className="relative rounded-2xl bg-ocean-bg/90 border border-ocean-border shadow-floating focus-within:border-ocean-aqua focus-within:ring-2 focus-within:ring-ocean-aqua/20 transition-all">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept="application/pdf"
          className="hidden"
          aria-label="Upload PDF report"
        />

        {/* Multiline Input Textarea */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('chat.input_placeholder')}
          rows={1}
          className="w-full pt-3.5 pb-12 px-4 bg-transparent text-sm text-ink-primary placeholder:text-ink-muted resize-none focus:outline-none"
          aria-label="Chat input message"
        />

        {/* Left Action Buttons: Attachment & Voice */}
        <div className="absolute left-3 bottom-2.5 flex items-center gap-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="p-2 rounded-lg text-ink-secondary hover:text-ocean-aqua hover:bg-ocean-elevated transition-colors"
            title="Attach Groundwater Report (PDF)"
            aria-label="Attach PDF"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-ocean-aqua" />
            ) : (
              <Paperclip className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleSpeech}
            className={`p-2 rounded-lg transition-colors ${
              isListening
                ? 'bg-red-950/60 text-status-error animate-pulse border border-red-500/50'
                : 'text-ink-secondary hover:text-ocean-aqua hover:bg-ocean-elevated'
            }`}
            title={isListening ? 'Listening... click to stop' : 'Voice Input (Hindi / English)'}
            aria-label="Voice input"
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        {/* Right Action Button: Send or Stop */}
        <div className="absolute right-3 bottom-2.5 flex items-center gap-2">
          {generating ? (
            <button
              type="button"
              onClick={stopGeneration}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-950/50 text-status-error hover:bg-red-900/50 text-xs font-semibold transition-colors border border-red-500/40"
              title="Stop Generation"
              aria-label="Stop generation"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{t('chat.stop')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim()}
              className="flex items-center justify-center p-2 rounded-xl bg-ocean-accent text-ink-primary hover:bg-ocean-accent/80 disabled:opacity-35 disabled:hover:bg-ocean-accent transition-all shadow-subtle border border-ocean-aqua/30"
              title="Send Message (Enter)"
              aria-label="Send message"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          )}
        </div>
      </div>

      {/* Institutional Disclaimer */}
      <div className="flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-secondary mt-2.5">
        <Info className="w-3.5 h-3.5 text-ink-muted shrink-0" />
        <span>
          INGRES Virtual Assistant is grounded in official CGWB data. Verify critical hydrogeological metrics with statutory assessments.
        </span>
      </div>
    </div>
  );
};
