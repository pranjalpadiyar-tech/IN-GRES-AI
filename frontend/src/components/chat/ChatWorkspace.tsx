import React, { useRef, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { ChatMessage } from './ChatMessage';
import { ChatComposer } from './ChatComposer';
import { SuggestedPrompts } from './SuggestedPrompts';
import { TopNav } from '../layout/TopNav';
import { OceanBackground } from '../common/OceanBackground';

interface ChatWorkspaceProps {
  onToggleSidebar?: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({ onToggleSidebar }) => {
  const { messages, generating } = useChat();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, generating]);

  return (
    <div className="relative flex-1 flex flex-col h-screen overflow-hidden bg-ocean-bg">
      {/* Realistic Animated Ocean Environment */}
      <OceanBackground />

      {/* Enterprise Top Navigation */}
      <TopNav onToggleSidebar={onToggleSidebar} />

      {/* Main Conversation Stream */}
      <main className="flex-1 overflow-y-auto scrollbar-thin relative z-10">
        {messages.length === 0 ? (
          <SuggestedPrompts />
        ) : (
          <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 space-y-5">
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
      </main>

      {/* Message Composer Container */}
      <footer className="shrink-0 bg-ocean-surface/90 border-t border-ocean-border backdrop-blur-md relative z-10">
        <ChatComposer />
      </footer>
    </div>
  );
};
