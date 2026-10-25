import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Droplets, Sparkles, MessageSquarePlus, Share2, Menu } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { LanguageSelector } from '../common/LanguageSelector';

interface TopNavProps {
  onToggleSidebar?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onToggleSidebar }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeConversation, createNewChat } = useChat();

  return (
    <header className="h-14 border-b border-surface-border bg-surface/80 backdrop-blur-md px-4 flex items-center justify-between z-20 shrink-0">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated"
            title="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2">
          <Droplets className="w-4 h-4 text-water" />
          <h1 className="font-semibold text-sm text-ink-primary truncate max-w-xs md:max-w-md">
            {activeConversation ? activeConversation.title : 'IN-GRES AI Groundwater Assistant'}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Model Indicator Badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-water/10 border border-water/20 text-water text-[11px] font-mono">
          <Sparkles className="w-3 h-3 text-water" />
          <span>IN-GRES Grounded RAG</span>
        </div>

        {/* New Chat Shortcut */}
        <button
          onClick={() => {
            createNewChat();
            navigate('/chat');
          }}
          className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated transition-colors"
          title="New Chat"
        >
          <MessageSquarePlus className="w-4 h-4" />
        </button>

        {/* Share Button */}
        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            alert('Conversation link copied to clipboard!');
          }}
          className="hidden md:flex p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated transition-colors"
          title="Share Conversation"
        >
          <Share2 className="w-4 h-4" />
        </button>

        {/* Language Selector */}
        <LanguageSelector compact />

        {/* User Avatar */}
        {user ? (
          <button
            onClick={() => navigate('/settings')}
            className="w-7 h-7 rounded-full bg-surface-elevated border border-surface-border flex items-center justify-center text-xs font-bold text-water hover:border-water/40 transition-colors"
            title="Account Settings"
          >
            {user.name.charAt(0).toUpperCase()}
          </button>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="text-xs px-2.5 py-1 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary hover:border-water/40 transition-colors"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
};
