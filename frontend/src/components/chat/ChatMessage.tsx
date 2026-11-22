import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Droplets,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Message } from '../../types';
import { SourceCitation } from './SourceCitation';
import { useChat } from '../../context/ChatContext';
import { voiceAssistant } from '../../services/voiceAssistant';

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, isStreaming = false }) => {
  const { submitFeedback, sendMessage } = useChat();
  const [copied, setCopied] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<number | undefined>(message.feedback);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    const checkStatus = () => {
      setIsSpeaking(voiceAssistant.getSpeakingMessageId() === message.id);
    };
    const timer = setInterval(checkStatus, 250);
    return () => clearInterval(timer);
  }, [message.id]);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      voiceAssistant.stopSpeaking();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      voiceAssistant.speak(
        message.content,
        message.id,
        undefined,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedback = async (rating: number) => {
    setLocalFeedback(rating);
    await submitFeedback(message.id, rating);
  };

  const isUser = message.role === 'user';

  // Format inline markdown (bold, code, links)
  const formatInline = (text: string) => {
    let formatted = text.replace(
      /\*\*(.*?)\*\*/g,
      '<strong class="text-[#f3f3ec] font-semibold">$1</strong>'
    );
    formatted = formatted.replace(
      /\*(.*?)\*/g,
      '<em class="text-[#9b9b9b]">$1</em>'
    );
    formatted = formatted.replace(
      /`([^`]+)`/g,
      '<code class="px-1.5 py-0.5 rounded bg-white/5 font-mono text-[12px] text-[#65d8e8] border border-white/10">$1</code>'
    );
    return formatted;
  };

  // Structured content renderer with table, header, and list support
  const renderFormattedContent = (content: string) => {
    const rawLines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let inTable = false;
    let tableRows: string[][] = [];

    const flushTable = (key: string) => {
      if (tableRows.length === 0) return;
      const [header, , ...body] = tableRows;
      elements.push(
        <div key={key} className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-black/40">
          <table className="w-full text-left text-xs text-[#e0e0d7] border-collapse">
            {header && (
              <thead className="bg-white/[0.04] border-b border-white/10">
                <tr>
                  {header.map((col, cIdx) => (
                    <th key={cIdx} className="px-3 py-2.5 font-semibold text-[#65d8e8] uppercase tracking-wider text-[11px]">
                      {col.trim()}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {body.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className={`border-b border-white/5 transition-colors ${
                    rIdx % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.02]'
                  } hover:bg-white/[0.05]`}
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-2 text-[#e0e0d7]"
                      dangerouslySetInnerHTML={{ __html: formatInline(cell.trim()) }}
                    />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableRows = [];
      inTable = false;
    };

    for (let idx = 0; idx < rawLines.length; idx++) {
      const line = rawLines[idx];

      // Detect Table Line
      if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
        inTable = true;
        const cols = line.split('|').slice(1, -1);
        if (cols.every((c) => /^\s*[-:]+\s*$/.test(c))) {
          tableRows.push([]);
        } else {
          tableRows.push(cols);
        }
        continue;
      } else if (inTable) {
        flushTable(`tbl-${idx}`);
      }

      // H3 Headings
      if (line.startsWith('### ')) {
        elements.push(
          <h3
            key={idx}
            className="font-serif text-lg font-medium text-[#f3f3ec] mt-5 mb-2 flex items-center gap-2"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#65d8e8] shrink-0" />
            <span>{line.replace('### ', '')}</span>
          </h3>
        );
        continue;
      }

      // H4 Headings
      if (line.startsWith('#### ')) {
        elements.push(
          <h4
            key={idx}
            className="text-xs font-semibold text-[#65d8e8] uppercase tracking-wider mt-4 mb-1.5"
          >
            {line.replace('#### ', '')}
          </h4>
        );
        continue;
      }

      // Blockquotes
      if (line.startsWith('> ')) {
        elements.push(
          <div
            key={idx}
            className="my-3 p-3.5 rounded-r-xl border-l-2 border-[#65d8e8] bg-white/[0.02] text-[#9b9b9b] text-xs leading-relaxed italic"
          >
            {line.replace('> ', '')}
          </div>
        );
        continue;
      }

      // Bullet points
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const item = line.slice(2);
        elements.push(
          <div key={idx} className="flex items-start gap-2.5 my-1.5 pl-2 text-sm text-[#e0e0d7]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#65d8e8] mt-2 shrink-0" />
            <span
              className="leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formatInline(item) }}
            />
          </div>
        );
        continue;
      }

      // Numbered lists
      if (/^\d+\.\s/.test(line)) {
        elements.push(
          <div key={idx} className="my-1.5 pl-2 text-sm text-[#e0e0d7] flex items-start gap-2">
            <span
              className="leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formatInline(line) }}
            />
          </div>
        );
        continue;
      }

      // Empty lines
      if (!line.trim()) {
        elements.push(<div key={idx} className="h-2" />);
        continue;
      }

      // Standard paragraphs
      elements.push(
        <p
          key={idx}
          className="text-sm text-[#e0e0d7] leading-relaxed my-1"
          dangerouslySetInnerHTML={{ __html: formatInline(line) }}
        />
      );
    }

    if (inTable) {
      flushTable('tbl-end');
    }

    return elements;
  };

  return (
    <div
      className={`rounded-2xl sm:rounded-3xl transition-all ${
        isUser
          ? 'bg-[#191b19] border border-white/10 p-4 sm:p-5 ml-auto max-w-2xl backdrop-blur-md shadow-card text-[#f3f3ec]'
          : 'bg-[#111312]/85 border border-white/8 shadow-floating p-5 sm:p-7 backdrop-blur-xl text-[#e0e0d7]'
      }`}
    >
      {/* Message Header */}
      <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              isUser
                ? 'bg-white/5 text-[#e0e0d7] border border-white/10'
                : 'bg-[#65d8e8]/15 text-[#65d8e8] border border-[#65d8e8]/30'
            }`}
          >
            {isUser ? <User className="w-3.5 h-3.5" /> : <Droplets className="w-3.5 h-3.5" />}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-serif font-medium text-xs text-[#f3f3ec]">
              {isUser ? 'You' : 'IN-GRES AI'}
            </span>
            {!isUser && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono text-[#65d8e8] bg-[#65d8e8]/10 border border-[#65d8e8]/20">
                CGWB Grounded RAG
              </span>
            )}
          </div>
        </div>

        {/* Message Timestamp */}
        {message.created_at && (
          <span className="text-[11px] text-[#616162] font-mono">
            {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {/* Message Body Content */}
      <div className="space-y-1">
        {renderFormattedContent(message.content)}
        {isStreaming && (
          <span className="inline-block w-2 h-4 bg-[#65d8e8] animate-pulse ml-1 align-middle" />
        )}
      </div>

      {/* Multi-Source Research Citations */}
      {message.citations && message.citations.length > 0 && (
        <SourceCitation citations={message.citations} />
      )}

      {/* Assistant Action Bar: Copy, Feedback & Retry */}
      {!isUser && !isStreaming && (
        <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-[#9b9b9b]">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopy}
              className="btn-tactile-secondary px-2.5 py-1 rounded-full text-[11px] gap-1.5"
              title="Copy message"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#69c99a]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {/* Voice Assistant Playback Button */}
            <button
              onClick={handleToggleSpeech}
              className={`btn-tactile-secondary px-2.5 py-1 rounded-full text-[11px] gap-1.5 transition-all ${
                isSpeaking ? '!text-[#65d8e8] !bg-[#65d8e8]/20 !border-[#65d8e8]/40 shadow-[0_0_12px_rgba(101,216,232,0.3)]' : ''
              }`}
              title={isSpeaking ? "Stop Voice Playback / रोकें" : "Listen in Hindi/English / आवाज़ में सुनें"}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#65d8e8] animate-pulse" />
                  <span>Stop / रोकें</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#65d8e8]" />
                  <span>Listen / सुनें</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleFeedback(1)}
              className={`btn-tactile-icon h-7 w-7 rounded-full ${
                localFeedback === 1 ? '!text-[#69c99a] !bg-[#69c99a]/15 !border-[#69c99a]/30' : ''
              }`}
              title="Helpful"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleFeedback(-1)}
              className={`btn-tactile-icon h-7 w-7 rounded-full ${
                localFeedback === -1 ? '!text-[#ef7777] !bg-[#ef7777]/15 !border-[#ef7777]/30' : ''
              }`}
              title="Not helpful"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatMessage;
