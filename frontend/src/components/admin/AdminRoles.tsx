import React from 'react';
import { ShieldCheck, Lock, Check, X } from 'lucide-react';

export const AdminRoles: React.FC = () => {
  const roles = [
    {
      role: 'GUEST',
      description: 'Public documentation and landing page visitors. No session persistence.',
      color: 'text-ink-muted',
    },
    {
      role: 'USER',
      description: 'Registered public researchers and citizens. Private chats, history, groundwater maps, document uploads.',
      color: 'text-ink-primary',
    },
    {
      role: 'RESEARCHER',
      description: 'Academic and institutional hydrologists. Advanced analytical tools, custom dataset imports, and research exports.',
      color: 'text-water',
    },
    {
      role: 'ADMIN',
      description: 'System administrators. User management, document oversight, operational telemetry, and audit reviews.',
      color: 'text-status-warning',
    },
    {
      role: 'SUPER_ADMIN',
      description: 'Root system authorities. Full administrator provisioning, AI model routing, and security configurations.',
      color: 'text-purple-400',
    },
  ];

  const permissions = [
    { perm: 'chat:read_write', label: 'AI Chatbot Queries & History', guest: false, user: true, res: true, admin: true, super: true },
    { perm: 'analytics:export', label: 'Groundwater GIS & CSV Export', guest: false, user: true, res: true, admin: true, super: true },
    { perm: 'documents:upload', label: 'Upload & Summarize Reports', guest: false, user: true, res: true, admin: true, super: true },
    { perm: 'datasets:import', label: 'Custom Hydrogeology Import', guest: false, user: false, res: true, admin: true, super: true },
    { perm: 'users:manage', label: 'User Management & Suspension', guest: false, user: false, res: false, admin: true, super: true },
    { perm: 'audit:view', label: 'Security & Audit Log Review', guest: false, user: false, res: false, admin: true, super: true },
    { perm: 'system:super_admin', label: 'Super Admin Provisioning & Settings', guest: false, user: false, res: false, admin: false, super: true },
  ];

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      <div className="border-b border-surface-border pb-4">
        <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-status-warning" />
          <span>Role-Based Access Control (RBAC) Matrix</span>
        </h2>
        <p className="text-xs text-ink-muted mt-1">
          Strict authorization rules enforced server-side on all FastAPI routes and MongoDB queries
        </p>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {roles.map((r) => (
          <div key={r.role} className="p-4 rounded-2xl bg-surface border border-surface-border space-y-1.5">
            <span className={`font-mono font-bold text-xs ${r.color}`}>{r.role}</span>
            <p className="text-[11px] text-ink-secondary leading-relaxed">{r.description}</p>
          </div>
        ))}
      </div>

      {/* Permission Matrix Table */}
      <div className="rounded-2xl border border-surface-border bg-surface overflow-hidden">
        <div className="p-4 border-b border-surface-border">
          <h3 className="font-semibold text-xs text-ink-primary">Permission Entitlement Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-elevated border-b border-surface-border text-ink-muted font-mono uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-4">Capability</th>
                <th className="py-2.5 px-4 text-center">GUEST</th>
                <th className="py-2.5 px-4 text-center">USER</th>
                <th className="py-2.5 px-4 text-center">RESEARCHER</th>
                <th className="py-2.5 px-4 text-center">ADMIN</th>
                <th className="py-2.5 px-4 text-center">SUPER_ADMIN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/60">
              {permissions.map((p) => (
                <tr key={p.perm} className="hover:bg-surface-elevated/40">
                  <td className="py-2.5 px-4 font-medium text-ink-primary">{p.label}</td>
                  <td className="py-2.5 px-4 text-center">{renderCheck(p.guest)}</td>
                  <td className="py-2.5 px-4 text-center">{renderCheck(p.user)}</td>
                  <td className="py-2.5 px-4 text-center">{renderCheck(p.res)}</td>
                  <td className="py-2.5 px-4 text-center">{renderCheck(p.admin)}</td>
                  <td className="py-2.5 px-4 text-center">{renderCheck(p.super)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  function renderCheck(val: boolean) {
    return val ? (
      <Check className="w-4 h-4 text-status-success mx-auto" />
    ) : (
      <X className="w-3.5 h-3.5 text-ink-muted/40 mx-auto" />
    );
  }
};
