import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Send,
  Square,
  Mic,
  MicOff,
  Paperclip,
  Loader2,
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

  // Auto-resize textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [input]);

  // Initialize Speech Recognition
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
      alert('Speech recognition is not supported in this browser. Please try Chrome or Edge.');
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
      // Send a query referencing the newly uploaded document
      sendMessage(
        `Please summarize the uploaded groundwater report: "${res.data.title}" and explain key findings.`,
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
    <div className="p-3 sm:p-4 bg-background/90 backdrop-blur-md border-t border-surface-border">
      <div className="max-w-3xl mx-auto relative rounded-2xl bg-surface border border-surface-border focus-within:border-water/50 transition-all shadow-lg">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept="application/pdf"
          className="hidden"
        />

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('chat.input_placeholder')}
          rows={1}
          className="w-full pt-3 pb-12 px-4 bg-transparent text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted resize-none focus:outline-none scrollbar-none"
        />

        <div className="absolute left-3 bottom-2.5 flex items-center gap-1.5">
          {/* Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated transition-colors"
            title="Attach Groundwater PDF Report"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-water" />
            ) : (
              <Paperclip className="w-4 h-4" />
            )}
          </button>

          {/* Voice Input Button */}
          <button
            onClick={toggleSpeech}
            className={`p-1.5 rounded-lg transition-colors ${
              isListening
                ? 'bg-status-error/20 text-status-error animate-pulse'
                : 'text-ink-muted hover:text-ink-primary hover:bg-surface-elevated'
            }`}
            title={isListening ? 'Listening... click to stop' : 'Voice Input (Hindi / English)'}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        <div className="absolute right-3 bottom-2.5 flex items-center gap-2">
          {generating ? (
            <button
              onClick={stopGeneration}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-status-error/15 text-status-error hover:bg-status-error/25 text-xs font-medium transition-colors"
              title="Stop Generation"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{t('chat.stop')}</span>
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="p-2 rounded-xl bg-water text-background hover:bg-water/90 disabled:opacity-30 disabled:hover:bg-water transition-all shadow-sm"
              title="Send Message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <p className="text-center text-[10px] text-ink-muted mt-2">
        IN-GRES AI uses official Central Ground Water Board (CGWB) data. Verify critical scientific metrics with field assessments.
      </p>
    </div>
  );
};
