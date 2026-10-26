import React, { useState } from 'react';
import {
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Droplets,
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

  // Render markdown-like formatting (headers, bullet points, bold, quotes, tables)
  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith('### ')) {
        return (
          <h3 key={idx} className="text-sm font-bold text-ink-primary mt-3 mb-1.5 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-water"></span>
            {line.replace('### ', '')}
          </h3>
        );
      }
      if (line.startsWith('#### ')) {
        return (
          <h4 key={idx} className="text-xs font-semibold text-water mt-2 mb-1">
            {line.replace('#### ', '')}
          </h4>
        );
      }
      // Blockquotes
      if (line.startsWith('> ')) {
        return (
          <div
            key={idx}
            className="my-2 p-2.5 rounded-lg bg-surface border-l-2 border-water/60 text-ink-secondary text-xs italic"
          >
            {line.replace('> ', '')}
          </div>
        );
      }
      // Bullet points
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const item = line.slice(2);
        return (
          <div key={idx} className="flex items-start gap-2 my-1 pl-2 text-xs text-ink-primary">
            <span className="w-1 h-1 rounded-full bg-water/60 mt-1.5 shrink-0" />
            <span dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
          </div>
        );
      }
      // Numbered lists
      if (/^\d+\.\s/.test(line)) {
        return (
          <div key={idx} className="my-1 pl-2 text-xs text-ink-primary flex items-start gap-1.5">
            <span dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
          </div>
        );
      }
      // Empty lines
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }
      // Normal paragraphs
      return (
        <p
          key={idx}
          className="text-xs text-ink-primary leading-relaxed my-1"
          dangerouslySetInnerHTML={{ __html: formatInline(line) }}
        />
      );
    });
  };

  const formatInline = (text: string) => {
    // Bold
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong class="text-ink-primary font-semibold">$1</strong>');
    // Italics
    formatted = formatted.replace(/\*(.*?)\*/g, '<em class="text-ink-secondary">$1</em>');
    // Code blocks
    formatted = formatted.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-surface-elevated font-mono text-[11px] text-water">$1</code>');
    return formatted;
  };

  return (
    <div
      className={`py-4 px-4 sm:px-6 flex gap-3 transition-colors ${
        isUser ? 'bg-transparent' : 'bg-surface/40 border-y border-surface-border/50'
      }`}
    >
      {/* Avatar */}
      <div className="shrink-0 mt-0.5">
        {isUser ? (
          <div className="w-7 h-7 rounded-full bg-surface-elevated border border-surface-border flex items-center justify-center text-ink-secondary">
            <User className="w-3.5 h-3.5" />
          </div>
        ) : (
          <div className="w-7 h-7 rounded-full bg-water/10 border border-water/30 flex items-center justify-center text-water shadow-[0_0_10px_rgba(101,216,232,0.15)]">
            <Droplets className="w-3.5 h-3.5" />
          </div>
        )}
      </div>

      {/* Message Body */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-xs text-ink-primary">
            {isUser ? 'You' : 'IN-GRES AI'}
          </span>
          {!isUser && (
            <span className="text-[10px] text-water font-mono bg-water/10 px-1.5 py-0.5 rounded">
              CGWB RAG
            </span>
          )}
        </div>

        <div className="space-y-1">
          {!message.content && isStreaming ? (
            <div className="flex items-center gap-2 text-xs text-ink-muted py-1">
              <span className="w-2 h-2 rounded-full bg-water animate-ping" />
              <span>Synthesizing CGWB groundwater intelligence...</span>
            </div>
          ) : (
            renderFormattedContent(message.content)
          )}
          {isStreaming && message.content && (
            <span className="inline-block w-1.5 h-3.5 bg-water animate-pulse align-middle ml-1" />
          )}
        </div>

        {/* Citations */}
        {!isUser && message.citations && message.citations.length > 0 && (
          <SourceCitation citations={message.citations} />
        )}

        {/* Action Controls for Assistant Messages */}
        {!isUser && !isStreaming && (
          <div className="flex items-center gap-2 mt-3 pt-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink-primary transition-colors p-1 rounded hover:bg-surface-elevated"
              title="Copy to clipboard"
            >
              {copied ? <Check className="w-3 h-3 text-status-success" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              onClick={() => handleFeedback(1)}
              className={`p-1 rounded hover:bg-surface-elevated transition-colors ${
                localFeedback === 1 ? 'text-status-success' : 'text-ink-muted hover:text-ink-primary'
              }`}
              title="Accurate & helpful"
            >
              <ThumbsUp className="w-3 h-3" />
            </button>

            <button
              onClick={() => handleFeedback(-1)}
              className={`p-1 rounded hover:bg-surface-elevated transition-colors ${
                localFeedback === -1 ? 'text-status-error' : 'text-ink-muted hover:text-ink-primary'
              }`}
              title="Inaccurate or insufficient"
            >
              <ThumbsDown className="w-3 h-3" />
            </button>

            <button
              onClick={() => sendMessage(message.content)}
              className="flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink-primary transition-colors p-1 rounded hover:bg-surface-elevated"
              title="Regenerate response"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Regenerate</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
