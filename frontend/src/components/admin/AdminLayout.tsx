import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  FolderOpen,
  Database,
  Bot,
  Languages,
  LineChart,
  Activity,
  FileSpreadsheet,
  Sliders,
  UserCheck,
  LogOut,
  ArrowLeft,
  Droplets,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AdminOverview } from './AdminOverview';
import { AdminUserManagement } from './AdminUserManagement';
import { AdminRoles } from './AdminRoles';
import { AdminDocuments } from './AdminDocuments';
import { AdminDatasets } from './AdminDatasets';
import { AdminAiConfig } from './AdminAiConfig';
import { AdminAuditLogs } from './AdminAuditLogs';
import { AdminHealth } from './AdminHealth';
import { AdminSettings } from './AdminSettings';

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('overview');

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background text-center p-6">
        <div className="p-4 rounded-full bg-status-error/10 text-status-error mb-4">
          <ShieldCheck className="w-10 h-10" />
        </div>
        <h2 className="text-xl font-bold text-ink-primary">Access Denied</h2>
        <p className="text-xs text-ink-muted mt-2 max-w-sm">
          You do not have administrative privileges to access the IN-GRES AI Control Panel.
        </p>
        <button
          onClick={() => navigate('/chat')}
          className="mt-6 px-4 py-2 rounded-xl bg-surface-elevated border border-surface-border text-xs text-ink-primary hover:border-water/40 transition-colors"
        >
          Return to Chat
        </button>
      </div>
    );
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'roles', label: 'Roles & Permissions', icon: ShieldCheck },
    { id: 'documents', label: 'Documents', icon: FolderOpen },
    { id: 'datasets', label: 'Groundwater Datasets', icon: Database },
    { id: 'ai-config', label: 'AI & RAG Engine', icon: Bot },
    { id: 'health', label: 'System Health', icon: Activity },
    { id: 'audit-logs', label: 'Audit Logs', icon: FileSpreadsheet },
    { id: 'settings', label: 'System Settings', icon: Sliders },
  ];

  return (
    <div className="flex h-screen bg-background text-ink-primary overflow-hidden">
      {/* Admin Sidebar */}
      <aside className="w-64 border-r border-surface-border bg-surface flex flex-col shrink-0">
        {/* Brand */}
        <div className="p-4 border-b border-surface-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-surface-elevated border border-status-warning/40 flex items-center justify-center text-status-warning">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-bold text-xs tracking-wide text-ink-primary">IN-GRES AI</h1>
              <p className="text-[10px] text-status-warning uppercase font-mono font-semibold">
                Admin Console
              </p>
            </div>
          </div>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-status-warning/15 text-status-warning font-semibold'
                    : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="p-3 border-t border-surface-border bg-surface-elevated/40 space-y-1">
          <button
            onClick={() => navigate('/chat')}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-water" />
            <span>Return to User App</span>
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-status-error hover:bg-status-error/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Content */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto scrollbar-thin">
        {/* Header */}
        <header className="h-14 border-b border-surface-border bg-surface/60 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-ink-muted">Console /</span>
            <span className="font-semibold text-ink-primary capitalize">{activeTab.replace('-', ' ')}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-status-warning/10 text-status-warning border border-status-warning/20">
              Role: {user?.role}
            </span>
            <span className="text-xs text-ink-secondary">{user?.email}</span>
          </div>
        </header>

        {/* View Switcher */}
        <div className="flex-1 p-6">
          {activeTab === 'overview' && <AdminOverview />}
          {activeTab === 'users' && <AdminUserManagement />}
          {activeTab === 'roles' && <AdminRoles />}
          {activeTab === 'documents' && <AdminDocuments />}
          {activeTab === 'datasets' && <AdminDatasets />}
          {activeTab === 'ai-config' && <AdminAiConfig />}
          {activeTab === 'health' && <AdminHealth />}
          {activeTab === 'audit-logs' && <AdminAuditLogs />}
          {activeTab === 'settings' && <AdminSettings />}
        </div>
      </main>
    </div>
  );
};
