import React, { useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { ChatMessage } from './ChatMessage';
import { ChatComposer } from './ChatComposer';
import { SuggestedPrompts } from './SuggestedPrompts';
import { TopNav } from '../layout/TopNav';
import { FluidBackground } from '../fluid/FluidBackground';

interface ChatWorkspaceProps {
  onToggleSidebar?: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({ onToggleSidebar }) => {
  const { i18n } = useTranslation();
  const { messages, generating, sendMessage } = useChat();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, generating]);

  // Extract follow-ups if last message is from assistant
  const lastMsg = messages[messages.length - 1];

  return (
    <div className="relative flex-1 flex flex-col h-screen overflow-hidden bg-background">
      <FluidBackground intensity={0.6} />

      <TopNav onToggleSidebar={onToggleSidebar} />

      {/* Messages Scroll Area */}
      <div className="relative z-10 flex-1 overflow-y-auto scrollbar-thin">
        {messages.length === 0 ? (
          <SuggestedPrompts />
        ) : (
          <div className="max-w-3xl mx-auto divide-y divide-surface-border/40 pb-6">
            {messages.map((m, idx) => (
              <ChatMessage
                key={m.id || idx}
                message={m}
                isStreaming={generating && idx === messages.length - 1 && m.role === 'assistant'}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Composer at Bottom */}
      <div className="relative z-10">
        <ChatComposer />
      </div>
    </div>
  );
};
