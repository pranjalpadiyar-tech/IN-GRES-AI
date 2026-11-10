import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageSquarePlus, Share2, Menu, ShieldCheck } from 'lucide-react';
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
    <header className="h-14 border-b border-surface-border bg-surface px-4 flex items-center justify-between z-20 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated transition-colors"
            title="Toggle Menu"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h1 className="font-bold text-sm text-ink-primary truncate max-w-xs md:max-w-md">
            {activeConversation ? activeConversation.title : 'INGRES Virtual Assistant'}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Verification Status Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-secondary text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse" />
          <span>CGWB Verified Data</span>
        </div>

        {/* New Conversation Shortcut */}
        <button
          onClick={() => {
            createNewChat();
            navigate('/chat');
          }}
          className="p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated transition-colors"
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
          className="hidden md:flex p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated transition-colors"
          title="Share Conversation"
          aria-label="Share Conversation"
        >
          <Share2 className="w-4 h-4" />
        </button>

        {/* Language Selector (22 Official Indian Languages) */}
        <LanguageSelector compact />

        {/* User Account / Sign In */}
        {user ? (
          <button
            onClick={() => navigate('/settings')}
            className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold hover:bg-primary-dark transition-colors shadow-subtle"
            title="Account Settings"
            aria-label="Account Settings"
          >
            {user.name.charAt(0).toUpperCase()}
          </button>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary-dark transition-colors shadow-subtle"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
};
