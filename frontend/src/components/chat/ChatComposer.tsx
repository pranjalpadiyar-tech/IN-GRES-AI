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
  const { i18n } = useTranslation();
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

    if (!file.name.endsWith('.pdf')) {
      alert('Only PDF reports are supported at this time.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name.replace('.pdf', ''));

    setUploading(true);
    try {
      const res = await api.post('/documents/upload', formData, {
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

  return (
    <div className="w-full">
      {/* Floating Glassmorphic Input Pod */}
      <div className="relative rounded-2xl sm:rounded-3xl border border-white/10 bg-[#111312]/90 backdrop-blur-xl p-3 shadow-floating transition-all focus-within:border-[#65d8e8]/50 focus-within:ring-2 focus-within:ring-[#65d8e8]/20">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question about groundwater conditions, trends, recharge, or policies..."
          rows={1}
          className="w-full bg-transparent text-sm text-[#e0e0d7] placeholder:text-[#616162] outline-none resize-none leading-relaxed px-2 py-1 max-h-40 scrollbar-thin"
        />

        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div className="flex items-center gap-1">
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

            {/* Voice Input */}
            <button
              type="button"
              onClick={toggleSpeech}
              className={`btn-tactile-icon h-8 w-8 rounded-full ${
                isListening
                  ? '!text-[#ef7777] !bg-[#ef7777]/20 !border-[#ef7777]/40 animate-pulse'
                  : ''
              }`}
              title={isListening ? 'Listening...' : 'Voice Input'}
              aria-label={isListening ? 'Stop Voice Input' : 'Start Voice Input'}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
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
