import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageSquarePlus, Share2, Menu, Droplets, ArrowUpRight } from 'lucide-react';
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
    <header className="h-14 border-b border-white/5 bg-[#080909]/75 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between z-20 shrink-0 select-none">
      {/* Left: Assistant Identity & Mobile Toggle */}
      <div className="flex items-center gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden btn-tactile-icon h-8 w-8 rounded-full"
            title="Toggle Menu"
            aria-label="Toggle Menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-[#65d8e8]/15 border border-[#65d8e8]/30 text-[#65d8e8] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
            <Droplets className="w-4 h-4" />
          </span>
          <div className="flex flex-col min-w-0">
            <h1 className="font-serif text-sm sm:text-base font-medium text-[#f3f3ec] truncate max-w-xs md:max-w-md">
              {activeConversation ? activeConversation.title : 'IN-GRES AI'}
            </h1>
            <span className="text-[10px] text-[#9b9b9b] truncate hidden sm:block">
              {activeConversation
                ? 'Groundwater Hydrogeology & Census Intelligence'
                : 'Understand the Water Beneath India'}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Operational Status & Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Real-time System Online Status */}
        <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1 text-[11px] font-medium text-[#9b9b9b] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-[#65d8e8] animate-pulse" />
          <span className="text-[#e0e0d7] font-medium">Grounded RAG</span>
          <span className="text-white/20">•</span>
          <span>CGWB Verified</span>
        </div>

        {/* New Conversation Shortcut */}
        <button
          onClick={() => {
            createNewChat();
            navigate('/chat');
          }}
          className="btn-tactile-icon h-8 w-8 rounded-full"
          title="New Conversation"
          aria-label="New Conversation"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
        </button>

        {/* Share Link Shortcut */}
        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            alert('Conversation link copied to clipboard!');
          }}
          className="hidden md:inline-flex btn-tactile-icon h-8 w-8 rounded-full"
          title="Share Conversation"
          aria-label="Share Conversation"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>

        {/* Multilingual Selector */}
        <LanguageSelector compact />

        {/* User Account / Sign In */}
        {user ? (
          <button
            onClick={() => navigate('/settings')}
            className="btn-tactile-primary w-8 h-8 rounded-full text-xs font-bold"
            title="Account Settings"
            aria-label="Account Settings"
          >
            {user.name.charAt(0).toUpperCase()}
          </button>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="btn-tactile-primary px-4 py-1.5 text-xs font-semibold rounded-full"
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
};

export default TopNav;
