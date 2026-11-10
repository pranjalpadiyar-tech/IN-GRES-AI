import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  MessageSquarePlus,
  Search,
  Pin,
  PinOff,
  Edit2,
  Trash2,
  BarChart3,
  MapPin,
  FolderOpen,
  FileText,
  Settings,
  Shield,
  LogOut,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  HelpCircle,
  ExternalLink,
  X,
  Award,
  Droplets,
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { LanguageSelector } from '../common/LanguageSelector';
import { Conversation } from '../../types';

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({ collapsed, onToggleCollapse }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const {
    conversations,
    activeConversation,
    selectConversation,
    createNewChat,
    renameConversation,
    deleteConversation,
    togglePinConversation,
  } = useChat();

  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  // Group conversations into Pinned, Today, Yesterday, Previous 7 Days, Older
  const groupedConversations = useMemo(() => {
    const filtered = conversations.filter((c) =>
      c.title.toLowerCase().includes(search.toLowerCase())
    );

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterday = today - 86400000;
    const sevenDaysAgo = today - 7 * 86400000;

    const pinned: Conversation[] = [];
    const todayList: Conversation[] = [];
    const yesterdayList: Conversation[] = [];
    const sevenDaysList: Conversation[] = [];
    const olderList: Conversation[] = [];

    filtered.forEach((c) => {
      if (c.pinned) {
        pinned.push(c);
        return;
      }
      const cDate = new Date(c.updated_at).getTime();
      if (cDate >= today) {
        todayList.push(c);
      } else if (cDate >= yesterday) {
        yesterdayList.push(c);
      } else if (cDate >= sevenDaysAgo) {
        sevenDaysList.push(c);
      } else {
        olderList.push(c);
      }
    });

    return { pinned, today: todayList, yesterday: yesterdayList, sevenDays: sevenDaysList, older: olderList };
  }, [conversations, search]);

  const handleStartRename = (c: Conversation) => {
    setEditingId(c.id);
    setEditTitle(c.title);
    setMenuOpenId(null);
  };

  const handleSaveRename = async (id: string) => {
    if (editTitle.trim()) {
      await renameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleConfirmDelete = async () => {
    if (deletingId) {
      await deleteConversation(deletingId);
      setDeletingId(null);
    }
  };

  return (
    <>
      <aside
        className={`relative flex flex-col h-screen bg-[#080909]/95 backdrop-blur-xl border-r border-white/5 transition-all duration-300 z-30 select-none shadow-2xl ${
          collapsed ? 'w-16' : 'w-72'
        }`}
      >
        {/* Header Branding */}
        <div className="flex items-center justify-between p-3.5 border-b border-white/5">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer overflow-hidden group"
          >
            <div className="w-8 h-8 rounded-full bg-[#65d8e8]/15 border border-[#65d8e8]/30 text-[#65d8e8] flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(101,216,232,0.2)]">
              <Droplets className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-serif font-bold text-sm text-[#f3f3ec] tracking-tight truncate">
                  IN-GRES AI
                </span>
                <span className="text-[10px] text-[#9b9b9b] font-medium tracking-wide truncate">
                  Ministry of Jal Shakti • CGWB
                </span>
              </div>
            )}
          </div>

          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-[#9b9b9b] hover:text-[#f3f3ec] hover:bg-white/5 transition-colors"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Action: New Conversation */}
        <div className="p-3">
          <button
            onClick={() => {
              createNewChat();
              if (location.pathname !== '/chat') navigate('/chat');
            }}
            className={`w-full flex items-center justify-center gap-2 py-2 px-3.5 rounded-full bg-[#e0e0d7] hover:bg-white text-[#080909] transition-all text-xs font-semibold shadow-[0_0_15px_rgba(224,224,215,0.15)] ${
              collapsed ? 'p-2' : ''
            }`}
            title="New Conversation"
          >
            <MessageSquarePlus className="w-4 h-4 shrink-0 text-[#080909]" />
            {!collapsed && <span>{t('nav.new_chat')}</span>}
          </button>
        </div>

        {/* Conversation Search Bar */}
        {!collapsed && (
          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#616162] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={t('nav.search_chats')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs bg-white/[0.03] border border-white/10 text-[#e0e0d7] placeholder:text-[#616162] focus:outline-none focus:border-[#65d8e8]/50 focus:bg-white/[0.05] transition-all"
              />
            </div>
          </div>
        )}

        {/* Grouped Conversation History */}
        <div className="flex-1 overflow-y-auto px-2 space-y-3.5 text-xs scrollbar-thin">
          {!collapsed && (
            <>
              {/* Pinned */}
              {groupedConversations.pinned.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold text-[#65d8e8] uppercase tracking-wider">
                    <Pin className="w-3 h-3 text-[#65d8e8]" />
                    <span>Pinned</span>
                  </div>
                  <div className="space-y-0.5">
                    {groupedConversations.pinned.map((c) => renderConversationItem(c))}
                  </div>
                </div>
              )}

              {/* Today */}
              {groupedConversations.today.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-[#616162] uppercase tracking-wider">
                    Today
                  </div>
                  <div className="space-y-0.5">
                    {groupedConversations.today.map((c) => renderConversationItem(c))}
                  </div>
                </div>
              )}

              {/* Yesterday */}
              {groupedConversations.yesterday.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-[#616162] uppercase tracking-wider">
                    Yesterday
                  </div>
                  <div className="space-y-0.5">
                    {groupedConversations.yesterday.map((c) => renderConversationItem(c))}
                  </div>
                </div>
              )}

              {/* Previous 7 Days */}
              {groupedConversations.sevenDays.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-[#616162] uppercase tracking-wider">
                    Previous 7 Days
                  </div>
                  <div className="space-y-0.5">
                    {groupedConversations.sevenDays.map((c) => renderConversationItem(c))}
                  </div>
                </div>
              )}

              {/* Older */}
              {groupedConversations.older.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-[#616162] uppercase tracking-wider">
                    Older
                  </div>
                  <div className="space-y-0.5">
                    {groupedConversations.older.map((c) => renderConversationItem(c))}
                  </div>
                </div>
              )}

              {conversations.length === 0 && (
                <div className="text-center py-8 text-[#616162] text-xs">
                  {t('chat.empty_state')}
                </div>
              )}
            </>
          )}
        </div>

        {/* Secondary Navigation Section */}
        <div className="p-2 border-t border-white/5 space-y-0.5 bg-[#080909]/60">
          <button
            onClick={() => navigate('/analytics')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              location.pathname === '/analytics'
                ? 'bg-white/[0.08] text-[#65d8e8] font-semibold border-l-2 border-[#65d8e8]'
                : 'text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7]'
            }`}
            title="Groundwater Analytics"
          >
            <BarChart3 className="w-4 h-4 text-[#65d8e8] shrink-0" />
            {!collapsed && <span>{t('nav.analytics')}</span>}
          </button>

          <button
            onClick={() => navigate('/map')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              location.pathname === '/map'
                ? 'bg-white/[0.08] text-[#65d8e8] font-semibold border-l-2 border-[#65d8e8]'
                : 'text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7]'
            }`}
            title="Interactive GIS Map"
          >
            <MapPin className="w-4 h-4 text-[#65d8e8] shrink-0" />
            {!collapsed && <span>{t('nav.gis_map')}</span>}
          </button>

          <button
            onClick={() => navigate('/documents')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              location.pathname === '/documents'
                ? 'bg-white/[0.08] text-[#65d8e8] font-semibold border-l-2 border-[#65d8e8]'
                : 'text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7]'
            }`}
            title="Document Library"
          >
            <FolderOpen className="w-4 h-4 text-[#9b9b9b] shrink-0" />
            {!collapsed && <span>{t('nav.documents')}</span>}
          </button>

          <button
            onClick={() => navigate('/#sources')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7] transition-all"
            title="Authoritative Sources"
          >
            <Award className="w-4 h-4 text-[#65d8e8] shrink-0" />
            {!collapsed && <span>Trusted Sources</span>}
          </button>

          <button
            onClick={() => navigate('/summarizer')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              location.pathname === '/summarizer'
                ? 'bg-white/[0.08] text-[#65d8e8] font-semibold border-l-2 border-[#65d8e8]'
                : 'text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7]'
            }`}
            title="PDF Summarizer"
          >
            <FileText className="w-4 h-4 text-[#9b9b9b] shrink-0" />
            {!collapsed && <span>{t('nav.summarizer')}</span>}
          </button>

          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                location.pathname.startsWith('/admin')
                  ? 'bg-amber-400/10 text-amber-300 font-semibold border-l-2 border-amber-400'
                  : 'text-amber-400/80 hover:bg-white/[0.04] hover:text-amber-300'
              }`}
              title="Admin Console"
            >
              <Shield className="w-4 h-4 text-amber-400 shrink-0" />
              {!collapsed && <span>{t('nav.admin_panel')}</span>}
            </button>
          )}

          <button
            onClick={() => navigate('/settings')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              location.pathname === '/settings'
                ? 'bg-white/[0.08] text-[#65d8e8] font-semibold border-l-2 border-[#65d8e8]'
                : 'text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7]'
            }`}
            title="Settings"
          >
            <Settings className="w-4 h-4 text-[#9b9b9b] shrink-0" />
            {!collapsed && <span>{t('nav.settings')}</span>}
          </button>

          {/* Help & Support Button */}
          <button
            onClick={() => setHelpOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7] transition-all"
            title="Help & Support"
          >
            <HelpCircle className="w-4 h-4 text-[#65d8e8] shrink-0" />
            {!collapsed && <span>Help & Support</span>}
          </button>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-white/5 bg-[#080909]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 text-[#f3f3ec] flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                {user ? user.name.charAt(0).toUpperCase() : 'G'}
              </div>
              {!collapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-xs text-[#f3f3ec] truncate">
                    {user ? user.name : 'Guest User'}
                  </span>
                  <span className="text-[10px] text-[#9b9b9b] truncate">
                    {user ? user.email : 'Public Session'}
                  </span>
                </div>
              )}
            </div>

            {!collapsed && (
              <div className="flex items-center gap-1.5">
                <LanguageSelector compact />
                {user ? (
                  <button
                    onClick={logout}
                    className="p-1.5 rounded-lg text-[#9b9b9b] hover:text-red-400 hover:bg-white/5 transition-colors"
                    title={t('nav.logout')}
                    aria-label="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/login')}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-[#f3f3ec] hover:bg-white/20 border border-white/15 transition-colors"
                  >
                    {t('nav.login')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#111312] border border-white/10 rounded-2xl max-w-sm w-full p-6 shadow-2xl animate-fade-in">
            <h3 className="font-serif font-bold text-base text-[#f3f3ec]">Delete Conversation</h3>
            <p className="text-xs text-[#9b9b9b] mt-2 leading-relaxed">
              Are you sure you want to delete this conversation and all associated hydrogeological inquiries? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                onClick={() => setDeletingId(null)}
                className="px-3.5 py-1.5 text-xs text-[#9b9b9b] hover:text-[#e0e0d7] rounded-full transition-colors border border-white/10 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 text-xs font-semibold bg-red-600/80 hover:bg-red-600 text-white rounded-full transition-colors shadow-sm"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Modal */}
      {helpOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#111312] border border-white/10 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#65d8e8]/15 border border-[#65d8e8]/30 text-[#65d8e8] flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h3 className="font-serif font-bold text-sm text-[#f3f3ec]">INGRES Virtual Assistant Help & Support</h3>
              </div>
              <button
                onClick={() => setHelpOpen(false)}
                className="p-1 rounded-lg text-[#9b9b9b] hover:text-[#f3f3ec] hover:bg-white/5 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-[#9b9b9b] leading-relaxed">
              <div>
                <h4 className="font-serif font-semibold text-[#f3f3ec] mb-1">About IN-GRES AI</h4>
                <p>
                  IN-GRES AI is an intelligent virtual assistant developed for the Central Ground Water Board (CGWB), Ministry of Jal Shakti. It uses retrieval-augmented generation (RAG) grounded in national groundwater assessments (2014–2024).
                </p>
              </div>

              <div>
                <h4 className="font-serif font-semibold text-[#f3f3ec] mb-1">Supported Query Types</h4>
                <ul className="list-disc list-inside space-y-1 text-[#9b9b9b]">
                  <li><strong className="text-[#e0e0d7]">State & District Status:</strong> "What is the groundwater status of Indore, MP?"</li>
                  <li><strong className="text-[#e0e0d7]">Resource Metrics:</strong> Annual extractable resource, annual draft, stage of extraction.</li>
                  <li><strong className="text-[#e0e0d7]">Multilingual Assistance:</strong> Supports 22 official Indian languages including Hindi, Tamil, Telugu, and Bengali.</li>
                  <li><strong className="text-[#e0e0d7]">Report Summarization:</strong> Upload PDF hydrogeological reports via the chat composer.</li>
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                <div>
                  <span className="font-medium text-[#e0e0d7] block">Official CGWB Portal</span>
                  <span className="text-[11px] text-[#616162]">National water data access and telemetry</span>
                </div>
                <a
                  href="https://cgwb.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#65d8e8]/15 border border-[#65d8e8]/30 text-[#65d8e8] hover:bg-[#65d8e8]/25 text-[11px] font-semibold transition-colors"
                >
                  <span>cgwb.gov.in</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setHelpOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-[#e0e0d7] hover:bg-white text-[#080909] rounded-full transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  function renderConversationItem(c: Conversation) {
    const isActive = activeConversation?.id === c.id;
    const isEditing = editingId === c.id;

    return (
      <div
        key={c.id}
        onClick={() => {
          if (!isEditing) {
            selectConversation(c.id);
            if (location.pathname !== '/chat') navigate('/chat');
          }
        }}
        className={`group relative flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-all ${
          isActive
            ? 'bg-white/[0.08] text-[#65d8e8] font-medium border-l-2 border-[#65d8e8]'
            : 'text-[#9b9b9b] hover:bg-white/[0.04] hover:text-[#e0e0d7]'
        }`}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
          {c.pinned && <Pin className="w-3 h-3 text-[#65d8e8] shrink-0" />}
          {isEditing ? (
            <input
              type="text"
              value={editTitle}
              autoFocus
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={() => handleSaveRename(c.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveRename(c.id);
                if (e.key === 'Escape') setEditingId(null);
              }}
              className="w-full bg-[#111312] border border-[#65d8e8] rounded px-1.5 py-0.5 text-xs text-[#f3f3ec] focus:outline-none"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="truncate">{c.title}</span>
          )}
        </div>

        {/* Options Menu Button */}
        {!isEditing && (
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpenId(menuOpenId === c.id ? null : c.id);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 text-[#9b9b9b] hover:text-[#f3f3ec] transition-opacity"
              title="Options"
              aria-label="Conversation options"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {menuOpenId === c.id && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpenId(null);
                  }}
                />
                <div
                  className="absolute right-0 top-full mt-1 w-32 rounded-xl border border-white/10 bg-[#111312] p-1.5 z-50 shadow-2xl backdrop-blur-xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => {
                      togglePinConversation(c.id);
                      setMenuOpenId(null);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-white/5 text-[#e0e0d7] text-xs transition-colors"
                  >
                    {c.pinned ? <PinOff className="w-3.5 h-3.5 text-[#65d8e8]" /> : <Pin className="w-3.5 h-3.5 text-[#65d8e8]" />}
                    <span>{c.pinned ? 'Unpin' : 'Pin'}</span>
                  </button>
                  <button
                    onClick={() => handleStartRename(c)}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-white/5 text-[#e0e0d7] text-xs transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Rename</span>
                  </button>
                  <button
                    onClick={() => {
                      setDeletingId(c.id);
                      setMenuOpenId(null);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-red-500/10 text-red-400 text-xs transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }
};
