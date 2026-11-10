import React, { useState } from 'react';
import {
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Message } from '../../types';
import { SourceCitation } from './SourceCitation';
import { useChat } from '../../context/ChatContext';

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, isStreaming = false }) => {
  const { submitFeedback, sendMessage } = useChat();
  const [copied, setCopied] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<number | undefined>(message.feedback);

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
      '<strong class="text-ink-primary font-semibold">$1</strong>'
    );
    formatted = formatted.replace(
      /\*(.*?)\*/g,
      '<em class="text-ink-secondary">$1</em>'
    );
    formatted = formatted.replace(
      /`([^`]+)`/g,
      '<code class="px-1.5 py-0.5 rounded bg-surface-elevated font-mono text-[12px] text-primary border border-surface-border">$1</code>'
    );
    return formatted;
  };

  // Structured content renderer with enterprise typography
  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // H3 Headings
      if (line.startsWith('### ')) {
        return (
          <h3
            key={idx}
            className="text-sm font-bold text-primary mt-4 mb-2 flex items-center gap-2 tracking-tight"
          >
            <span className="w-1.5 h-3.5 rounded-sm bg-secondary shrink-0" />
            <span>{line.replace('### ', '')}</span>
          </h3>
        );
      }
      // H4 Headings
      if (line.startsWith('#### ')) {
        return (
          <h4
            key={idx}
            className="text-xs font-semibold text-primary mt-3 mb-1.5 tracking-tight uppercase"
          >
            {line.replace('#### ', '')}
          </h4>
        );
      }
      // Blockquotes
      if (line.startsWith('> ')) {
        return (
          <div
            key={idx}
            className="my-2 p-3 rounded-lg bg-surface-elevated border-l-4 border-secondary text-ink-secondary text-xs italic leading-relaxed"
          >
            {line.replace('> ', '')}
          </div>
        );
      }
      // Bullet points
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const item = line.slice(2);
        return (
          <div key={idx} className="flex items-start gap-2.5 my-1.5 pl-2 text-xs sm:text-sm text-ink-primary">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-2 shrink-0" />
            <span
              className="leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formatInline(item) }}
            />
          </div>
        );
      }
      // Numbered lists
      if (/^\d+\.\s/.test(line)) {
        return (
          <div key={idx} className="my-1.5 pl-2 text-xs sm:text-sm text-ink-primary flex items-start gap-2">
            <span
              className="leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formatInline(line) }}
            />
          </div>
        );
      }
      // Empty lines
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }
      // Standard paragraphs
      return (
        <p
          key={idx}
          className="text-xs sm:text-sm text-ink-primary leading-relaxed my-1"
          dangerouslySetInnerHTML={{ __html: formatInline(line) }}
        />
      );
    });
  };

  return (
    <div
      className={`rounded-2xl transition-all ${
        isUser
          ? 'bg-surface-elevated border border-surface-border p-4 sm:p-5 ml-auto max-w-2xl'
          : 'bg-surface border border-surface-border shadow-card p-4 sm:p-6'
      }`}
    >
      {/* Message Header */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-surface-border/60">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              isUser
                ? 'bg-surface border border-surface-border text-ink-secondary'
                : 'bg-primary text-white shadow-subtle'
            }`}
          >
            {isUser ? <User className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-xs text-ink-primary">
                {isUser ? 'You' : 'INGRES Assistant'}
              </span>
              {!isUser && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-secondary-subtle text-secondary border border-water-border">
                  Official CGWB RAG
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Message Timestamp */}
        {message.created_at && (
          <span className="text-[11px] text-ink-muted">
            {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {/* Message Content */}
      <div className="space-y-1">
        {!message.content && isStreaming ? (
          <div className="flex items-center gap-2.5 py-3 text-xs sm:text-sm text-ink-secondary">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
            </span>
            <span className="font-medium">Looking for relevant information...</span>
          </div>
        ) : (
          renderFormattedContent(message.content)
        )}
        {isStreaming && message.content && (
          <span className="inline-block w-1.5 h-4 bg-secondary animate-pulse align-middle ml-1 rounded-sm" />
        )}
      </div>

      {/* Verified Source Citations */}
      {!isUser && message.citations && message.citations.length > 0 && (
        <SourceCitation citations={message.citations} />
      )}

      {/* Action Toolbar for Assistant Messages */}
      {!isUser && !isStreaming && (
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-surface-border text-xs text-ink-muted">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-surface-border bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink-primary transition-colors"
              title="Copy response to clipboard"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-status-success" />
                  <span className="text-status-success font-medium">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              onClick={() => sendMessage(message.content)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-surface-border bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink-primary transition-colors"
              title="Regenerate response"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Regenerate</span>
            </button>
          </div>

          {/* Feedback Controls */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] mr-1 hidden sm:inline text-ink-muted">Was this helpful?</span>
            <button
              onClick={() => handleFeedback(1)}
              className={`p-1.5 rounded-lg border border-surface-border hover:bg-surface-elevated transition-colors ${
                localFeedback === 1 ? 'bg-green-50 border-green-200 text-status-success' : 'text-ink-muted hover:text-ink-primary'
              }`}
              title="Helpful & Accurate"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleFeedback(-1)}
              className={`p-1.5 rounded-lg border border-surface-border hover:bg-surface-elevated transition-colors ${
                localFeedback === -1 ? 'bg-red-50 border-red-200 text-status-error' : 'text-ink-muted hover:text-ink-primary'
              }`}
              title="Needs improvement"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
