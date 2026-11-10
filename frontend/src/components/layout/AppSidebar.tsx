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
  ShieldCheck,
  MoreVertical,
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
        className={`relative flex flex-col h-screen bg-surface border-r border-surface-border transition-all duration-300 z-30 select-none ${
          collapsed ? 'w-16' : 'w-72'
        }`}
      >
        {/* Header Branding */}
        <div className="flex items-center justify-between p-3.5 border-b border-surface-border">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer overflow-hidden group"
          >
            <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-subtle shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-sm text-primary tracking-tight truncate">
                  INGRES Assistant
                </span>
                <span className="text-[10px] text-ink-secondary font-medium tracking-wide truncate">
                  Ministry of Jal Shakti • CGWB
                </span>
              </div>
            )}
          </div>

          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated transition-colors"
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
            className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-primary text-white hover:bg-primary-dark transition-all text-xs font-semibold shadow-subtle ${
              collapsed ? 'p-2' : ''
            }`}
            title="New Conversation"
          >
            <MessageSquarePlus className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{t('nav.new_chat')}</span>}
          </button>
        </div>

        {/* Conversation Search Bar */}
        {!collapsed && (
          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder={t('nav.search_chats')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-surface-elevated border border-surface-border text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-secondary focus:bg-white transition-all"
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
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold text-secondary uppercase tracking-wider">
                    <Pin className="w-3 h-3" />
                    <span>Pinned</span>
                  </div>
                  {groupedConversations.pinned.map((c) => renderConversationItem(c))}
                </div>
              )}

              {/* Today */}
              {groupedConversations.today.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                    Today
                  </div>
                  {groupedConversations.today.map((c) => renderConversationItem(c))}
                </div>
              )}

              {/* Yesterday */}
              {groupedConversations.yesterday.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                    Yesterday
                  </div>
                  {groupedConversations.yesterday.map((c) => renderConversationItem(c))}
                </div>
              )}

              {/* Previous 7 Days */}
              {groupedConversations.sevenDays.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                    Previous 7 Days
                  </div>
                  {groupedConversations.sevenDays.map((c) => renderConversationItem(c))}
                </div>
              )}

              {/* Older */}
              {groupedConversations.older.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                    Older
                  </div>
                  {groupedConversations.older.map((c) => renderConversationItem(c))}
                </div>
              )}

              {conversations.length === 0 && (
                <div className="text-center py-8 text-ink-muted text-xs">
                  {t('chat.empty_state')}
                </div>
              )}
            </>
          )}
        </div>

        {/* Secondary Navigation Section */}
        <div className="p-2 border-t border-surface-border space-y-0.5 bg-surface-elevated/30">
          <button
            onClick={() => navigate('/analytics')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/analytics'
                ? 'bg-blue-50 text-secondary font-semibold'
                : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
            }`}
            title="Groundwater Analytics"
          >
            <BarChart3 className="w-4 h-4 text-secondary shrink-0" />
            {!collapsed && <span>{t('nav.analytics')}</span>}
          </button>

          <button
            onClick={() => navigate('/map')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/map'
                ? 'bg-blue-50 text-secondary font-semibold'
                : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
            }`}
            title="Interactive GIS Map"
          >
            <MapPin className="w-4 h-4 text-secondary shrink-0" />
            {!collapsed && <span>{t('nav.gis_map')}</span>}
          </button>

          <button
            onClick={() => navigate('/documents')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/documents'
                ? 'bg-blue-50 text-secondary font-semibold'
                : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
            }`}
            title="Document Library"
          >
            <FolderOpen className="w-4 h-4 text-ink-secondary shrink-0" />
            {!collapsed && <span>{t('nav.documents')}</span>}
          </button>

          <button
            onClick={() => navigate('/summarizer')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/summarizer'
                ? 'bg-blue-50 text-secondary font-semibold'
                : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
            }`}
            title="PDF Summarizer"
          >
            <FileText className="w-4 h-4 text-ink-secondary shrink-0" />
            {!collapsed && <span>{t('nav.summarizer')}</span>}
          </button>

          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                location.pathname.startsWith('/admin')
                  ? 'bg-amber-50 text-status-warning font-semibold'
                  : 'text-status-warning hover:bg-surface-elevated'
              }`}
              title="Admin Console"
            >
              <Shield className="w-4 h-4 text-status-warning shrink-0" />
              {!collapsed && <span>{t('nav.admin_panel')}</span>}
            </button>
          )}

          <button
            onClick={() => navigate('/settings')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/settings'
                ? 'bg-blue-50 text-secondary font-semibold'
                : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
            }`}
            title="Settings"
          >
            <Settings className="w-4 h-4 text-ink-secondary shrink-0" />
            {!collapsed && <span>{t('nav.settings')}</span>}
          </button>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-surface-border bg-surface">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-subtle">
                {user ? user.name.charAt(0).toUpperCase() : 'G'}
              </div>
              {!collapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-xs text-ink-primary truncate">
                    {user ? user.name : 'Guest User'}
                  </span>
                  <span className="text-[10px] text-ink-secondary truncate">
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
                    className="p-1.5 rounded-lg text-ink-secondary hover:text-status-error hover:bg-surface-elevated transition-colors"
                    title={t('nav.logout')}
                    aria-label="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/login')}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-primary text-white hover:bg-primary-dark transition-colors"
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
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-surface-border rounded-2xl max-w-sm w-full p-6 shadow-floating animate-fade-in">
            <h3 className="font-bold text-base text-ink-primary">Delete Conversation</h3>
            <p className="text-xs text-ink-secondary mt-2 leading-relaxed">
              Are you sure you want to delete this conversation and all associated records? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                onClick={() => setDeletingId(null)}
                className="px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary rounded-lg transition-colors border border-surface-border hover:bg-surface-elevated"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-3.5 py-1.5 text-xs font-semibold bg-status-error text-white hover:bg-red-700 rounded-lg transition-colors shadow-subtle"
              >
                Delete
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
        className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
          isActive
            ? 'bg-blue-50 text-primary font-semibold border-l-2 border-secondary'
            : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
        }`}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
          {c.pinned && <Pin className="w-3 h-3 text-secondary shrink-0" />}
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
              className="w-full bg-white border border-secondary rounded px-1.5 py-0.5 text-xs text-ink-primary focus:outline-none"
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
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-surface text-ink-muted hover:text-ink-primary transition-opacity"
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
                  className="absolute right-0 top-full mt-1 w-32 rounded-lg border border-surface-border bg-surface p-1 z-50 shadow-floating"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => {
                      togglePinConversation(c.id);
                      setMenuOpenId(null);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-surface-elevated text-ink-primary text-xs"
                  >
                    {c.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    <span>{c.pinned ? 'Unpin' : 'Pin'}</span>
                  </button>
                  <button
                    onClick={() => handleStartRename(c)}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-surface-elevated text-ink-primary text-xs"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Rename</span>
                  </button>
                  <button
                    onClick={() => {
                      setDeletingId(c.id);
                      setMenuOpenId(null);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-red-50 text-status-error text-xs"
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
