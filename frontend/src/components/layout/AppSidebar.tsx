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
  HelpCircle,
  ExternalLink,
  Info,
  X,
  Award,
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
        className={`relative flex flex-col h-screen bg-ocean-surface border-r border-ocean-border transition-all duration-300 z-30 select-none shadow-floating ${
          collapsed ? 'w-16' : 'w-72'
        }`}
      >
        {/* Header Branding */}
        <div className="flex items-center justify-between p-3.5 border-b border-ocean-border">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer overflow-hidden group"
          >
            <div className="w-8 h-8 rounded-lg bg-ocean-accent/25 border border-ocean-aqua/40 text-ocean-aqua flex items-center justify-center shrink-0 shadow-aqua">
              <ShieldCheck className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-sm text-ink-primary tracking-tight truncate">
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
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-ocean-elevated transition-colors"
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
            className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-ocean-accent hover:bg-ocean-accent/80 text-ink-primary border border-ocean-aqua/30 transition-all text-xs font-semibold shadow-subtle ${
              collapsed ? 'p-2' : ''
            }`}
            title="New Conversation"
          >
            <MessageSquarePlus className="w-4 h-4 shrink-0 text-ocean-aqua" />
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
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-ocean-bg/80 border border-ocean-border text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-ocean-aqua focus:bg-ocean-bg transition-all"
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
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold text-ocean-aqua uppercase tracking-wider">
                    <Pin className="w-3 h-3 text-ocean-aqua" />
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
        <div className="p-2 border-t border-ocean-border space-y-0.5 bg-ocean-bg/40">
          <button
            onClick={() => navigate('/analytics')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/analytics'
                ? 'bg-ocean-accent/20 text-ocean-aqua font-semibold border-l-2 border-ocean-aqua'
                : 'text-ink-secondary hover:bg-ocean-elevated hover:text-ink-primary'
            }`}
            title="Groundwater Analytics"
          >
            <BarChart3 className="w-4 h-4 text-ocean-aqua shrink-0" />
            {!collapsed && <span>{t('nav.analytics')}</span>}
          </button>

          <button
            onClick={() => navigate('/map')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/map'
                ? 'bg-ocean-accent/20 text-ocean-aqua font-semibold border-l-2 border-ocean-aqua'
                : 'text-ink-secondary hover:bg-ocean-elevated hover:text-ink-primary'
            }`}
            title="Interactive GIS Map"
          >
            <MapPin className="w-4 h-4 text-ocean-aqua shrink-0" />
            {!collapsed && <span>{t('nav.gis_map')}</span>}
          </button>

          <button
            onClick={() => navigate('/documents')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/documents'
                ? 'bg-ocean-accent/20 text-ocean-aqua font-semibold border-l-2 border-ocean-aqua'
                : 'text-ink-secondary hover:bg-ocean-elevated hover:text-ink-primary'
            }`}
            title="Document Library"
          >
            <FolderOpen className="w-4 h-4 text-ink-secondary shrink-0" />
            {!collapsed && <span>{t('nav.documents')}</span>}
          </button>

          <button
            onClick={() => navigate('/#sources')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-ink-secondary hover:bg-ocean-elevated hover:text-ink-primary transition-colors"
            title="Authoritative Sources"
          >
            <Award className="w-4 h-4 text-ocean-aqua shrink-0" />
            {!collapsed && <span>Trusted Sources</span>}
          </button>

          <button
            onClick={() => navigate('/summarizer')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/summarizer'
                ? 'bg-ocean-accent/20 text-ocean-aqua font-semibold border-l-2 border-ocean-aqua'
                : 'text-ink-secondary hover:bg-ocean-elevated hover:text-ink-primary'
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
                  ? 'bg-amber-500/20 text-amber-300 font-semibold border-l-2 border-amber-400'
                  : 'text-amber-400 hover:bg-ocean-elevated'
              }`}
              title="Admin Console"
            >
              <Shield className="w-4 h-4 text-amber-400 shrink-0" />
              {!collapsed && <span>{t('nav.admin_panel')}</span>}
            </button>
          )}

          <button
            onClick={() => navigate('/settings')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              location.pathname === '/settings'
                ? 'bg-ocean-accent/20 text-ocean-aqua font-semibold border-l-2 border-ocean-aqua'
                : 'text-ink-secondary hover:bg-ocean-elevated hover:text-ink-primary'
            }`}
            title="Settings"
          >
            <Settings className="w-4 h-4 text-ink-secondary shrink-0" />
            {!collapsed && <span>{t('nav.settings')}</span>}
          </button>

          {/* Help & Support Button */}
          <button
            onClick={() => setHelpOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-ink-secondary hover:bg-ocean-elevated hover:text-ink-primary transition-colors"
            title="Help & Support"
          >
            <HelpCircle className="w-4 h-4 text-ocean-aqua shrink-0" />
            {!collapsed && <span>Help & Support</span>}
          </button>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-ocean-border bg-ocean-surface">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-ocean-accent border border-ocean-aqua/30 text-ink-primary flex items-center justify-center font-bold text-xs shrink-0 shadow-subtle">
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
                    className="p-1.5 rounded-lg text-ink-secondary hover:text-status-error hover:bg-ocean-elevated transition-colors"
                    title={t('nav.logout')}
                    aria-label="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/login')}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-ocean-accent text-ink-primary hover:bg-ocean-accent/80 border border-ocean-aqua/30 transition-colors"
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
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-ocean-surface border border-ocean-border rounded-2xl max-w-sm w-full p-6 shadow-floating animate-fade-in">
            <h3 className="font-bold text-base text-ink-primary">Delete Conversation</h3>
            <p className="text-xs text-ink-secondary mt-2 leading-relaxed">
              Are you sure you want to delete this conversation and all associated hydrogeological inquiries? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                onClick={() => setDeletingId(null)}
                className="px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary rounded-lg transition-colors border border-ocean-border hover:bg-ocean-elevated"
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

      {/* Help & Support Modal */}
      {helpOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-ocean-surface border border-ocean-border rounded-2xl max-w-lg w-full p-6 shadow-floating animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-ocean-border">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-ocean-accent/20 border border-ocean-aqua/30 text-ocean-aqua flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-ink-primary">INGRES Virtual Assistant Help & Support</h3>
              </div>
              <button
                onClick={() => setHelpOpen(false)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-ocean-elevated transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-ink-secondary leading-relaxed">
              <div>
                <h4 className="font-semibold text-ink-primary mb-1">About IN-GRES AI</h4>
                <p>
                  IN-GRES AI is an intelligent virtual assistant developed for the Central Ground Water Board (CGWB), Ministry of Jal Shakti. It uses retrieval-augmented generation (RAG) grounded in national groundwater assessments (2014–2024).
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-ink-primary mb-1">Supported Query Types</h4>
                <ul className="list-disc list-inside space-y-1 text-ink-secondary">
                  <li><strong className="text-ink-primary">State & District Status:</strong> "What is the groundwater status of Indore, MP?"</li>
                  <li><strong className="text-ink-primary">Resource Metrics:</strong> Annual extractable resource, annual draft, stage of extraction.</li>
                  <li><strong className="text-ink-primary">Multilingual Assistance:</strong> Supports 22 official Indian languages including Hindi, Tamil, Telugu, and Bengali.</li>
                  <li><strong className="text-ink-primary">Report Summarization:</strong> Upload PDF hydrogeological reports via the chat composer.</li>
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-ocean-bg/70 border border-ocean-border flex items-center justify-between">
                <div>
                  <span className="font-medium text-ink-primary block">Official CGWB Portal</span>
                  <span className="text-[11px] text-ink-muted">National water data access and telemetry</span>
                </div>
                <a
                  href="https://cgwb.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-ocean-accent/30 text-ocean-aqua hover:bg-ocean-accent/50 text-[11px] font-semibold transition-colors"
                >
                  <span>cgwb.gov.in</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setHelpOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-ocean-accent text-ink-primary hover:bg-ocean-accent/80 rounded-lg transition-colors border border-ocean-aqua/30"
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
        className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
          isActive
            ? 'bg-ocean-elevated text-ink-primary font-semibold border-l-2 border-ocean-aqua'
            : 'text-ink-secondary hover:bg-ocean-elevated/70 hover:text-ink-primary'
        }`}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
          {c.pinned && <Pin className="w-3 h-3 text-ocean-aqua shrink-0" />}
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
              className="w-full bg-ocean-bg border border-ocean-aqua rounded px-1.5 py-0.5 text-xs text-ink-primary focus:outline-none"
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
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-ocean-surface text-ink-muted hover:text-ink-primary transition-opacity"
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
                  className="absolute right-0 top-full mt-1 w-32 rounded-lg border border-ocean-border bg-ocean-surface p-1 z-50 shadow-floating"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => {
                      togglePinConversation(c.id);
                      setMenuOpenId(null);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-ocean-elevated text-ink-primary text-xs"
                  >
                    {c.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    <span>{c.pinned ? 'Unpin' : 'Pin'}</span>
                  </button>
                  <button
                    onClick={() => handleStartRename(c)}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-ocean-elevated text-ink-primary text-xs"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Rename</span>
                  </button>
                  <button
                    onClick={() => {
                      setDeletingId(c.id);
                      setMenuOpenId(null);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-red-950/40 text-status-error text-xs"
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
