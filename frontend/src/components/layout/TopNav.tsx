import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageSquarePlus, Share2, Menu, ShieldCheck, Activity } from 'lucide-react';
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
    <header className="h-14 border-b border-ocean-border bg-ocean-surface/85 backdrop-blur-md px-4 flex items-center justify-between z-20 shrink-0 select-none shadow-subtle">
      {/* Left: Assistant Identity & Mobile Toggle */}
      <div className="flex items-center gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated transition-colors"
            title="Toggle Menu"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-ocean-accent/20 border border-ocean-aqua/30 text-ocean-aqua flex items-center justify-center shrink-0 shadow-aqua">
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <div className="flex flex-col min-w-0">
            <h1 className="font-bold text-sm text-ink-primary truncate max-w-xs md:max-w-md tracking-tight">
              {activeConversation ? activeConversation.title : 'IN-GRES AI Virtual Assistant'}
            </h1>
            <span className="text-[10px] text-ink-secondary font-medium tracking-wide truncate hidden sm:block">
              Central Ground Water Board (CGWB) • Ministry of Jal Shakti
            </span>
          </div>
        </div>
      </div>

      {/* Right: Operational Status & Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Real-time System Online Status */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-bg/70 border border-ocean-border text-ink-secondary text-[11px] font-medium">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-emerald-400 font-semibold tracking-wide">Ready</span>
          <span className="text-ocean-border">•</span>
          <span className="text-ink-secondary">CGWB Verified</span>
        </div>

        {/* New Conversation Shortcut */}
        <button
          onClick={() => {
            createNewChat();
            navigate('/chat');
          }}
          className="p-2 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated border border-transparent hover:border-ocean-border transition-colors"
          title="New Conversation"
          aria-label="New Conversation"
        >
          <MessageSquarePlus className="w-4 h-4" />
        </button>

        {/* Share Link Shortcut */}
        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            alert('Conversation link copied to clipboard!');
          }}
          className="hidden md:flex p-2 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated border border-transparent hover:border-ocean-border transition-colors"
          title="Share Conversation"
          aria-label="Share Conversation"
        >
          <Share2 className="w-4 h-4" />
        </button>

        {/* Multilingual Selector (22 Indian Languages + English) */}
        <LanguageSelector compact />

        {/* User Account / Sign In */}
        {user ? (
          <button
            onClick={() => navigate('/settings')}
            className="w-8 h-8 rounded-full bg-ocean-accent text-ink-primary border border-ocean-aqua/40 flex items-center justify-center text-xs font-bold hover:brightness-110 transition-all shadow-subtle"
            title="Account Settings"
            aria-label="Account Settings"
          >
            {user.name.charAt(0).toUpperCase()}
          </button>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-ocean-accent text-ink-primary hover:bg-ocean-accent/80 border border-ocean-aqua/30 transition-all shadow-subtle"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
};
