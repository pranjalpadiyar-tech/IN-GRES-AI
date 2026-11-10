import React, { useRef, useEffect } from 'react';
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
  const { messages, generating } = useChat();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, generating]);

  return (
    <div className="relative flex-1 flex flex-col h-screen overflow-hidden bg-[#080909] text-[#e0e0d7]">
      {/* Interactive WebGL2 Fluid Simulation Shader */}
      <FluidBackground intensity={0.75} />

      {/* Noise Texture Overlay */}
      <div className="grain-overlay" />

      {/* Top Navigation */}
      <TopNav onToggleSidebar={onToggleSidebar} />

      {/* Main Conversation Stream */}
      <main className="flex-1 overflow-y-auto scrollbar-thin relative z-10">
        {messages.length === 0 ? (
          <SuggestedPrompts />
        ) : (
          <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6">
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

      {/* Message Composer Footer */}
      <footer className="shrink-0 bg-[#080909]/80 border-t border-white/5 backdrop-blur-md relative z-10 px-4 py-3">
        <div className="max-w-4xl mx-auto w-full">
          <ChatComposer />
        </div>
      </footer>
    </div>
  );
};

export default ChatWorkspace;
