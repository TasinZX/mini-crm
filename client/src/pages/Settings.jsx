import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import { ROLE_LABELS } from '../lib/utils.js';
import api from '../lib/api.js';

function Card({ title, description, children }) {
  return (
    <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5">
      <h2 className="text-sm font-semibold text-[#111827]">{title}</h2>
      {description && <p className="text-xs text-gray-400 mt-0.5 mb-4">{description}</p>}
      <div className={description ? '' : 'mt-4'}>{children}</div>
    </div>
  );
}

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user.name);
  const [savingProfile, setSavingProfile] = useState(false);

  const [workspaceName, setWorkspaceName] = useState(user.workspace?.name || '');
  const [savingWorkspace, setSavingWorkspace] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [savingPw, setSavingPw] = useState(false);

  const isOwner = user.role === 'OWNER';

  async function saveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.patch('/auth/me', { name });
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveWorkspace(e) {
    e.preventDefault();
    setSavingWorkspace(true);
    try {
      await api.patch('/team/workspace', { name: workspaceName });
      await refreshUser();
      toast.success('Workspace renamed');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to rename workspace');
    } finally {
      setSavingWorkspace(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setSavingPw(true);
    try {
      await api.patch('/auth/me', pw);
      toast.success('Password changed');
      setPw({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="max-w-2xl flex flex-col gap-5">
      <Card title="Profile" description="Your personal details">
        <form onSubmit={saveProfile} className="flex flex-col gap-4">
          <Input label="Name" value={name} onChange={e => setName(e.target.value)} />
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Email</label>
            <input value={user.email} disabled className="h-10 px-3 rounded-[6px] border border-[#E5E7EB] bg-gray-50 text-gray-400 text-sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Role: <span className="font-medium text-gray-600">{ROLE_LABELS[user.role]}</span></span>
            <Button type="submit" disabled={savingProfile || !name.trim() || name === user.name}>
              {savingProfile ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Workspace" description={isOwner ? 'The name your team sees' : 'Only the workspace owner can rename this'}>
        <form onSubmit={saveWorkspace} className="flex items-end gap-3">
          <div className="flex-1">
            <Input value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} disabled={!isOwner} />
          </div>
          {isOwner && (
            <Button type="submit" disabled={savingWorkspace || !workspaceName.trim() || workspaceName === user.workspace?.name}>
              {savingWorkspace ? 'Saving…' : 'Save'}
            </Button>
          )}
        </form>
      </Card>

      <Card title="Change Password" description="Use at least 8 characters">
        <form onSubmit={savePassword} className="flex flex-col gap-4">
          <Input label="Current Password" type="password" value={pw.currentPassword} onChange={e => setPw(p => ({ ...p, currentPassword: e.target.value }))} required />
          <Input label="New Password" type="password" value={pw.newPassword} onChange={e => setPw(p => ({ ...p, newPassword: e.target.value }))} minLength={8} required />
          <div className="flex justify-end">
            <Button type="submit" disabled={savingPw || !pw.currentPassword || pw.newPassword.length < 8}>
              {savingPw ? 'Saving…' : 'Change password'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
