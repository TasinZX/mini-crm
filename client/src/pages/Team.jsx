import { useState } from 'react';
import { useTeam } from '../hooks/useTeam.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/ui/Modal.jsx';
import Input, { Select } from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import { ROLE_LABELS } from '../lib/utils.js';
import api from '../lib/api.js';

const ROLE_BADGE = {
  OWNER: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  ADMIN: 'bg-blue-50 text-blue-600 border-blue-100',
  MEMBER: 'bg-gray-100 text-gray-500 border-gray-200'
};

function AddMemberModal({ isOpen, onClose, onSaved, canMakeAdmin }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'MEMBER' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await api.post('/team/members', form);
      toast.success(`${form.name} added to the team`);
      setForm({ name: '', email: '', password: '', role: 'MEMBER' });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Team Member" width="440px">
      <form onSubmit={submit} className="flex flex-col gap-4">
        {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-[6px] px-3 py-2">{error}</div>}
        <Input label="Name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full name" required />
        <Input label="Email *" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="teammate@company.com" required />
        <Input label="Temporary Password *" type="text" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min. 8 characters — share with them" minLength={8} required />
        {canMakeAdmin && (
          <Select label="Role" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Admin — can manage team</option>
          </Select>
        )}
        <p className="text-xs text-gray-400">They'll sign in with this email and password. They can change the password later in Settings.</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={loading}>{loading ? 'Adding…' : 'Add member'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function Team() {
  const { members, loading, refetch } = useTeam();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [addOpen, setAddOpen] = useState(false);

  const isOwner = user.role === 'OWNER';
  const canManage = user.role === 'OWNER' || user.role === 'ADMIN';

  async function afterChange() {
    await refetch();
    await refreshUser(); // keep assignee pickers in sync app-wide
  }

  async function changeRole(m, role) {
    try {
      await api.patch(`/team/members/${m.id}`, { role });
      toast.success(`${m.name} is now ${ROLE_LABELS[role]}`);
      afterChange();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change role');
    }
  }

  async function removeMember(m) {
    if (!confirm(`Remove ${m.name} from the workspace? Their contacts and tasks will become unassigned.`)) return;
    try {
      await api.delete(`/team/members/${m.id}`);
      toast.info(`${m.name} removed`);
      afterChange();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove member');
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-gray-500">{members.length} member{members.length !== 1 ? 's' : ''} in this workspace</p>
        {canManage && <Button onClick={() => setAddOpen(true)}>+ Add Member</Button>}
      </div>

      <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] divide-y divide-[#F3F4F6]">
        {members.map(m => (
          <div key={m.id} className="flex items-center gap-3 px-5 py-4">
            <Avatar name={m.name} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-[#111827] truncate">{m.name}</p>
                {m.id === user.id && <span className="text-xs text-gray-400">(you)</span>}
              </div>
              <p className="text-xs text-gray-400 truncate">{m.email}</p>
            </div>

            <div className="hidden sm:flex flex-col items-end text-xs text-gray-400 mr-2">
              <span>{m._count?.assignedContacts ?? 0} contacts</span>
              <span>{m._count?.assignedTasks ?? 0} open tasks</span>
            </div>

            {isOwner && m.role !== 'OWNER' ? (
              <select
                value={m.role}
                onChange={e => changeRole(m, e.target.value)}
                className="text-xs border border-[#E5E7EB] rounded-[6px] h-8 px-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="MEMBER">Member</option>
                <option value="ADMIN">Admin</option>
              </select>
            ) : (
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${ROLE_BADGE[m.role]}`}>
                {ROLE_LABELS[m.role]}
              </span>
            )}

            {canManage && m.role !== 'OWNER' && m.id !== user.id && (
              <button
                onClick={() => removeMember(m)}
                title="Remove"
                className="w-8 h-8 rounded-[6px] hover:bg-red-50 flex items-center justify-center text-gray-400 hover:text-red-500"
              >🗑</button>
            )}
          </div>
        ))}
      </div>

      <AddMemberModal isOpen={addOpen} onClose={() => setAddOpen(false)} onSaved={afterChange} canMakeAdmin={isOwner} />
    </div>
  );
}
