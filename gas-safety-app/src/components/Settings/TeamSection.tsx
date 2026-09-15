import React, { useEffect, useState } from 'react';
import { api, session, SessionUser } from '../../services/api';
import { Users, UserPlus, KeyRound, CheckCircle, RefreshCw, ShieldCheck } from 'lucide-react';

export const TeamSection: React.FC = () => {
  const currentUser = session.getUser();
  const isAdmin = currentUser?.role === 'admin';

  // --- Change my own password ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess(false);
    setPwSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setPwSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => setPwSuccess(false), 4000);
    } catch (err: any) {
      setPwError(err.message || 'Failed to change password');
    } finally {
      setPwSaving(false);
    }
  };

  // --- Team members (admin only) ---
  const [members, setMembers] = useState<(SessionUser & { has_password: boolean })[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(isAdmin);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'engineer'>('engineer');
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    api.listTeamMembers()
      .then(setMembers)
      .catch((err) => console.error('Error loading team members:', err))
      .finally(() => setLoadingMembers(false));
  }, [isAdmin]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    setAddSuccess(false);
    setAddSaving(true);
    try {
      const created = await api.createTeamMember({
        name: newName,
        email: newEmail,
        role: newRole,
      });
      setMembers((prev) => [...prev, created]);
      setNewName('');
      setNewEmail('');
      setNewRole('engineer');
      setAddSuccess(true);
      setTimeout(() => setAddSuccess(false), 4000);
    } catch (err: any) {
      setAddError(err.message || 'Failed to add user');
    } finally {
      setAddSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Change my password */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-100">
          <KeyRound className="w-4 h-4 text-amber-600" />
          <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
            Change My Password
          </h2>
        </div>

        {pwSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-300/80 rounded-xl text-emerald-900 flex items-center space-x-2 text-xs sm:text-sm font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            <span>Password updated successfully.</span>
          </div>
        )}
        {pwError && <p className="text-sm text-red-600">{pwError}</p>}

        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
          />
          <input
            type="password"
            placeholder="New password (min 8 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={pwSaving}
              className="flex items-center space-x-2 px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold shadow-2xs transition active:scale-95 disabled:opacity-50"
            >
              {pwSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4 text-amber-400" />}
              <span>Update Password</span>
            </button>
          </div>
        </form>
      </div>

      {/* Team members - admin only */}
      {isAdmin && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-100">
            <Users className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Team Members
            </h2>
          </div>

          {loadingMembers ? (
            <div className="flex items-center text-slate-500 text-sm py-4">
              <RefreshCw className="w-4 h-4 animate-spin mr-2 text-amber-500" />
              Loading team members...
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
              {members.map((m) => (
                <div key={m.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{m.name}</p>
                    <p className="text-xs text-slate-500">{m.email}</p>
                    {!m.has_password && (
                      <p className="text-xs text-amber-600 font-semibold mt-0.5">Invited — not signed in yet</p>
                    )}
                  </div>
                  <span className={`flex items-center gap-1 text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-md ${m.role === 'admin' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                    {m.role === 'admin' && <ShieldCheck className="w-3 h-3" />}
                    {m.role}
                  </span>
                </div>
              ))}
              {members.length === 0 && (
                <p className="px-3.5 py-3 text-sm text-slate-500">No team members yet.</p>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-amber-600" />
              Add a User
            </h3>

            {addSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-300/80 rounded-xl text-emerald-900 flex items-center space-x-2 text-xs sm:text-sm font-bold">
                <CheckCircle className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>User added successfully.</span>
              </div>
            )}
            {addError && <p className="text-sm text-red-600">{addError}</p>}

            <form onSubmit={handleAddUser} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
              />
              <input
                type="email"
                placeholder="Email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'admin' | 'engineer')}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-1 focus:ring-slate-900 focus:border-slate-900 sm:col-span-2"
              >
                <option value="engineer">Engineer</option>
                <option value="admin">Admin</option>
              </select>
              <p className="text-xs text-slate-500 sm:col-span-2 -mt-1">
                They'll set their own password the first time they sign in with this email.
              </p>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={addSaving}
                  className="flex items-center space-x-2 px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold shadow-2xs transition active:scale-95 disabled:opacity-50"
                >
                  {addSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4 text-amber-400" />}
                  <span>Add User</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
