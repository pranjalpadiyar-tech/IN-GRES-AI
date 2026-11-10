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
      '<strong class="text-white font-semibold">$1</strong>'
    );
    formatted = formatted.replace(
      /\*(.*?)\*/g,
      '<em class="text-ink-secondary">$1</em>'
    );
    formatted = formatted.replace(
      /`([^`]+)`/g,
      '<code class="px-1.5 py-0.5 rounded bg-ocean-bg font-mono text-[12px] text-ocean-aqua border border-ocean-border">$1</code>'
    );
    return formatted;
  };

  // Structured content renderer with enterprise typography & table support
  const renderFormattedContent = (content: string) => {
    const rawLines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let inTable = false;
    let tableRows: string[][] = [];

    const flushTable = (key: string) => {
      if (tableRows.length === 0) return;
      const [header, , ...body] = tableRows;
      elements.push(
        <div key={key} className="my-3 overflow-x-auto rounded-xl border border-ocean-border">
          <table className="w-full text-left text-xs text-ink-primary border-collapse">
            {header && (
              <thead className="bg-ocean-bg/90 border-b border-ocean-border">
                <tr>
                  {header.map((col, cIdx) => (
                    <th key={cIdx} className="px-3 py-2 font-semibold text-ocean-aqua uppercase tracking-wider text-[11px]">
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
                  className={`border-b border-ocean-border/50 transition-colors ${
                    rIdx % 2 === 0 ? 'bg-ocean-surface/40' : 'bg-ocean-surface/80'
                  } hover:bg-ocean-elevated/60`}
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-2 text-ink-primary"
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
        // Skip separator line (|---|---|)
        if (cols.every((c) => /^\s*[-:]+\s*$/.test(c))) {
          tableRows.push([]); // mark separator position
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
            className="text-sm font-bold text-ink-primary mt-4 mb-2 flex items-center gap-2 tracking-tight"
          >
            <span className="w-1.5 h-3.5 rounded-sm bg-ocean-aqua shrink-0 shadow-aqua" />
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
            className="text-xs font-semibold text-ocean-aqua mt-3 mb-1.5 tracking-tight uppercase"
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
            className="my-2.5 p-3 rounded-lg bg-ocean-bg/70 border-l-4 border-ocean-aqua text-ink-secondary text-xs italic leading-relaxed"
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
          <div key={idx} className="flex items-start gap-2.5 my-1.5 pl-2 text-xs sm:text-sm text-ink-primary">
            <span className="w-1.5 h-1.5 rounded-full bg-ocean-aqua mt-2 shrink-0 shadow-aqua" />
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
          <div key={idx} className="my-1.5 pl-2 text-xs sm:text-sm text-ink-primary flex items-start gap-2">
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
          className="text-xs sm:text-sm text-ink-primary leading-relaxed my-1"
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
      className={`rounded-2xl transition-all ${
        isUser
          ? 'bg-ocean-surface/90 border border-ocean-aqua/30 p-4 sm:p-5 ml-auto max-w-2xl backdrop-blur-md shadow-card'
          : 'bg-ocean-card/90 border border-ocean-border shadow-floating p-4 sm:p-6 backdrop-blur-md'
      }`}
    >
      {/* Message Header */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-ocean-border/60">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              isUser
                ? 'bg-ocean-surface border border-ocean-border text-ocean-aqua'
                : 'bg-ocean-card border border-ocean-aqua/40 text-ocean-aqua shadow-aqua'
            }`}
          >
            {isUser ? <User className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-semibold text-xs text-ink-primary">
                {isUser ? 'You' : 'INGRES Assistant'}
              </span>
              {!isUser && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-ocean-aqua/10 text-ocean-aqua border border-ocean-aqua/20">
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
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-ocean-aqua opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-ocean-aqua"></span>
            </span>
            <span className="font-medium text-ocean-aqua">Accessing CGWB groundwater database & synthesis...</span>
          </div>
        ) : (
          renderFormattedContent(message.content)
        )}
        {isStreaming && message.content && (
          <span className="inline-block w-1.5 h-4 bg-ocean-aqua animate-pulse align-middle ml-1 rounded-sm shadow-aqua" />
        )}
      </div>

      {/* Verified Source Citations */}
      {!isUser && message.citations && message.citations.length > 0 && (
        <SourceCitation citations={message.citations} />
      )}

      {/* Action Toolbar for Assistant Messages */}
      {!isUser && !isStreaming && (
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-ocean-border text-xs text-ink-muted">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-ocean-border bg-ocean-bg/70 hover:bg-ocean-elevated text-ink-secondary hover:text-ink-primary transition-colors"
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
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-ocean-border bg-ocean-bg/70 hover:bg-ocean-elevated text-ink-secondary hover:text-ink-primary transition-colors"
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
              className={`p-1.5 rounded-lg border border-ocean-border hover:bg-ocean-elevated transition-colors ${
                localFeedback === 1 ? 'bg-emerald-950/40 border-emerald-500/50 text-status-success' : 'text-ink-muted hover:text-ink-primary'
              }`}
              title="Helpful & Accurate"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleFeedback(-1)}
              className={`p-1.5 rounded-lg border border-ocean-border hover:bg-ocean-elevated transition-colors ${
                localFeedback === -1 ? 'bg-red-950/40 border-red-500/50 text-status-error' : 'text-ink-muted hover:text-ink-primary'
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
