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
            className="md:hidden p-1.5 rounded-lg text-[#9b9b9b] hover:text-[#e0e0d7] hover:bg-white/5 transition-colors"
            title="Toggle Menu"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-[#65d8e8]/15 text-[#65d8e8] flex items-center justify-center shrink-0">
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
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Real-time System Online Status */}
        <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-[#9b9b9b] backdrop-blur">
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
          className="p-2 rounded-full bg-white/[0.03] border border-white/10 text-[#9b9b9b] hover:text-[#e0e0d7] hover:bg-white/10 transition-colors"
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
          className="hidden md:flex p-2 rounded-full bg-white/[0.03] border border-white/10 text-[#9b9b9b] hover:text-[#e0e0d7] hover:bg-white/10 transition-colors"
          title="Share Conversation"
          aria-label="Share Conversation"
        >
          <Share2 className="w-4 h-4" />
        </button>

        {/* Multilingual Selector */}
        <LanguageSelector compact />

        {/* User Account / Sign In */}
        {user ? (
          <button
            onClick={() => navigate('/settings')}
            className="w-8 h-8 rounded-full bg-[#e0e0d7] text-[#080909] flex items-center justify-center text-xs font-bold hover:brightness-110 transition-all"
            title="Account Settings"
            aria-label="Account Settings"
          >
            {user.name.charAt(0).toUpperCase()}
          </button>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="rounded-full bg-[#e0e0d7] px-4 py-1.5 text-xs font-semibold text-[#080909] hover:bg-white transition-colors"
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
};

export default TopNav;
