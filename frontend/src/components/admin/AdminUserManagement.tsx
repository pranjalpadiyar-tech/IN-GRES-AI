import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  CheckCircle,
  Ban,
  Shield,
  KeyRound,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  UserPlus,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import { User, UserRole, UserStatus } from '../../types';

export const AdminUserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [skip, setSkip] = useState(0);
  const [limit] = useState(15);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [actionType, setActionType] = useState<'suspend' | 'activate' | 'role' | 'revoke' | 'delete' | null>(null);
  const [targetRole, setTargetRole] = useState<UserRole>('USER');

  // New User Creation Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('USER');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, [search, roleFilter, statusFilter, skip]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params: any = { skip, limit };
      if (search) params.q = search;
      if (roleFilter !== 'All') params.role = roleFilter;
      if (statusFilter !== 'All') params.status = statusFilter;

      const res = await api.get('/admin/users', { params });
      setUsers(res.data.users);
      setTotal(res.data.total);
    } catch (e) {
      console.error('Failed to load users', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword) {
      alert('Please fill in all fields.');
      return;
    }
    setCreating(true);
    try {
      await api.post('/admin/users', {
        name: newUserName.trim(),
        email: newUserEmail.trim(),
        password: newUserPassword,
        role: newUserRole,
      });
      setShowCreateModal(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      await fetchUsers();
      alert('User created successfully!');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create user');
    } finally {
      setCreating(false);
    }
  };

  const handleExecuteAction = async () => {
    if (!selectedUser || !actionType) return;

    try {
      if (actionType === 'suspend') {
        await api.patch(`/admin/users/${selectedUser.id}/status`, { status: 'SUSPENDED' });
      } else if (actionType === 'activate') {
        await api.patch(`/admin/users/${selectedUser.id}/status`, { status: 'ACTIVE' });
      } else if (actionType === 'role') {
        await api.patch(`/admin/users/${selectedUser.id}/role`, { role: targetRole });
      } else if (actionType === 'revoke') {
        await api.delete(`/admin/users/${selectedUser.id}/sessions`);
      } else if (actionType === 'delete') {
        await api.delete(`/admin/users/${selectedUser.id}`);
      }
      await fetchUsers();
      closeModal();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Operation failed');
    }
  };

  const closeModal = () => {
    setSelectedUser(null);
    setActionType(null);
  };

  return (
    <div className="space-y-4 animate-fade-in max-w-6xl">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-4 rounded-2xl border border-surface-border">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSkip(0);
            }}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-surface-elevated border border-surface-border text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/40"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setSkip(0);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none"
          >
            <option value="All">All Roles</option>
            <option value="USER">USER</option>
            <option value="RESEARCHER">RESEARCHER</option>
            <option value="ADMIN">ADMIN</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setSkip(0);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
            <option value="DEACTIVATED">DEACTIVATED</option>
          </select>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3 py-1.5 rounded-lg bg-water text-background hover:bg-water/90 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm ml-2"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add User</span>
          </button>
        </div>
      </div>

      {/* User Table */}
      <div className="rounded-2xl border border-surface-border bg-surface overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-elevated border-b border-surface-border text-ink-muted font-mono uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/60">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-surface-elevated/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink-primary">{u.name}</div>
                    <div className="text-ink-muted text-[11px]">{u.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded font-semibold ${
                        u.role === 'SUPER_ADMIN'
                          ? 'bg-purple-900/40 text-purple-300 border border-purple-700/50'
                          : u.role === 'ADMIN'
                          ? 'bg-status-warning/20 text-status-warning border border-status-warning/30'
                          : u.role === 'RESEARCHER'
                          ? 'bg-water/20 text-water border border-water/30'
                          : 'bg-surface-elevated text-ink-secondary'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        u.status === 'ACTIVE'
                          ? 'bg-status-success/15 text-status-success'
                          : u.status === 'SUSPENDED'
                          ? 'bg-status-error/15 text-status-error'
                          : 'bg-surface-elevated text-ink-muted'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-ink-muted">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-ink-muted">
                    {u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1">
                    {u.status === 'ACTIVE' ? (
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setActionType('suspend');
                        }}
                        className="px-2 py-1 rounded hover:bg-status-error/10 text-status-error text-[11px] transition-colors"
                        title="Suspend account"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setActionType('activate');
                        }}
                        className="px-2 py-1 rounded hover:bg-status-success/10 text-status-success text-[11px] transition-colors"
                        title="Activate account"
                      >
                        Activate
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setSelectedUser(u);
                        setTargetRole(u.role);
                        setActionType('role');
                      }}
                      className="px-2 py-1 rounded hover:bg-surface-elevated text-ink-secondary hover:text-ink-primary text-[11px] transition-colors"
                      title="Change user role"
                    >
                      Role
                    </button>

                    <button
                      onClick={() => {
                        setSelectedUser(u);
                        setActionType('revoke');
                      }}
                      className="px-2 py-1 rounded hover:bg-surface-elevated text-ink-muted hover:text-ink-primary text-[11px] transition-colors"
                      title="Revoke active sessions"
                    >
                      Revoke
                    </button>

                    <button
                      onClick={() => {
                        setSelectedUser(u);
                        setActionType('delete');
                      }}
                      className="px-2 py-1 rounded hover:bg-status-error/15 text-status-error/80 hover:text-status-error text-[11px] transition-colors"
                      title="Permanently delete user and records"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-ink-muted">
                    No users match current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-3 border-t border-surface-border bg-surface-elevated/40 flex items-center justify-between text-xs text-ink-muted">
          <span>
            Showing {users.length} of {total} registered accounts
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSkip(Math.max(0, skip - limit))}
              disabled={skip === 0}
              className="p-1 rounded hover:bg-surface text-ink-secondary disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-[11px]">
              Page {Math.floor(skip / limit) + 1} of {Math.ceil(total / limit) || 1}
            </span>
            <button
              onClick={() => setSkip(skip + limit)}
              disabled={skip + limit >= total}
              className="p-1 rounded hover:bg-surface text-ink-secondary disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {selectedUser && actionType && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-elevated border border-surface-border rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-fade-in space-y-4">
            <h3 className="font-semibold text-sm text-ink-primary flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-status-warning" />
              <span className="capitalize">{actionType} Account</span>
            </h3>

            {actionType === 'role' ? (
              <div className="space-y-2">
                <p className="text-xs text-ink-muted">
                  Assign new system access role to <strong>{selectedUser.name}</strong> ({selectedUser.email}):
                </p>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                >
                  <option value="USER">USER (Standard)</option>
                  <option value="RESEARCHER">RESEARCHER (Advanced tools)</option>
                  <option value="ADMIN">ADMIN (Operations & users)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full system)</option>
                </select>
              </div>
            ) : actionType === 'suspend' ? (
              <p className="text-xs text-ink-muted">
                Are you sure you want to suspend <strong>{selectedUser.name}</strong>? The user will immediately be barred from login and active sessions will be terminated.
              </p>
            ) : actionType === 'activate' ? (
              <p className="text-xs text-ink-muted">
                Reactivate account for <strong>{selectedUser.name}</strong> ({selectedUser.email})?
              </p>
            ) : actionType === 'delete' ? (
              <div className="space-y-2">
                <p className="text-xs text-status-error font-medium">
                  Warning: This action is permanent!
                </p>
                <p className="text-xs text-ink-muted">
                  Are you sure you want to permanently delete <strong>{selectedUser.name}</strong> ({selectedUser.email}) and all their associated chats, sessions, and uploaded documents?
                </p>
              </div>
            ) : (
              <p className="text-xs text-ink-muted">
                Revoke all active browser and refresh sessions for <strong>{selectedUser.name}</strong>?
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={closeModal}
                className="px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteAction}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  actionType === 'delete' || actionType === 'suspend'
                    ? 'bg-status-error text-white hover:bg-status-error/90'
                    : 'bg-water text-background hover:bg-water/90'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-elevated border border-surface-border rounded-2xl max-w-md w-full p-5 shadow-2xl animate-fade-in space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="font-semibold text-sm text-ink-primary flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-water" />
                <span>Create New User Account</span>
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-ink-muted hover:text-ink-primary text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3">
              <div>
                <label className="text-xs text-ink-muted block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Dr. Rajesh Verma"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none focus:border-water/40"
                />
              </div>

              <div>
                <label className="text-xs text-ink-muted block mb-1">Email / Username</label>
                <input
                  type="text"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="e.g. rajesh@cgwb.gov.in"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none focus:border-water/40"
                />
              </div>

              <div>
                <label className="text-xs text-ink-muted block mb-1">Temporary Password</label>
                <input
                  type="password"
                  required
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none focus:border-water/40"
                />
              </div>

              <div>
                <label className="text-xs text-ink-muted block mb-1">System Role</label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                >
                  <option value="USER">USER (Standard Citizen / Farmer / Student)</option>
                  <option value="RESEARCHER">RESEARCHER (Hydrologist / Scientist)</option>
                  <option value="ADMIN">ADMIN (Operations & Content Manager)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full Platform Authority)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-water text-background hover:bg-water/90 transition-colors disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
