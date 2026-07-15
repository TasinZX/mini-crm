import { useState, useEffect } from 'react';
import Modal from './Modal.jsx';
import Input, { Select } from './Input.jsx';
import Button from './Button.jsx';
import { useMembers, useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { toDateInputValue } from '../../lib/utils.js';
import api from '../../lib/api.js';

// lockedContact: { id, name } — when set, the task is tied to that contact and
// the contact picker is hidden (used from a contact's detail page).
export default function TaskModal({ isOpen, onClose, onSaved, task, lockedContact }) {
  const members = useMembers();
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ title: '', dueAt: '', priority: 'MEDIUM', assignedToId: '', contactId: '' });
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (task) {
      setForm({
        title: task.title || '',
        dueAt: toDateInputValue(task.dueAt),
        priority: task.priority || 'MEDIUM',
        assignedToId: task.assignedToId || '',
        contactId: task.contactId || ''
      });
    } else {
      setForm({
        title: '', dueAt: '', priority: 'MEDIUM',
        assignedToId: user?.id || '',
        contactId: lockedContact?.id || ''
      });
    }
    setError('');
  }, [task, isOpen, lockedContact, user]);

  // Load a lightweight contact list for the picker (only when not locked)
  useEffect(() => {
    if (!isOpen || lockedContact) return;
    api.get('/contacts', { params: { limit: 200, sort: 'name' } })
      .then(r => setContacts(r.data.contacts.map(c => ({ id: c.id, name: c.name }))))
      .catch(() => {});
  }, [isOpen, lockedContact]);

  function set(field, val) { setForm(f => ({ ...f, [field]: val })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) return setError('Task title is required');
    setLoading(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        dueAt: form.dueAt || null,
        priority: form.priority,
        assignedToId: form.assignedToId || null,
        contactId: lockedContact?.id || form.contactId || null
      };
      if (task?.id) {
        await api.patch(`/tasks/${task.id}`, payload);
        toast.success('Task updated');
      } else {
        await api.post('/tasks', payload);
        toast.success('Task added');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={task ? 'Edit Task' : 'New Task'} width="440px">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-[6px] px-3 py-2">{error}</div>
        )}
        <Input
          label="Title *"
          value={form.title}
          onChange={e => set('title', e.target.value)}
          placeholder="e.g. Call to confirm quote"
          autoFocus
          required
        />
        {lockedContact && (
          <div className="text-xs text-gray-500">
            Linked to <span className="font-medium text-[#111827]">{lockedContact.name}</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Input label="Due Date" type="date" value={form.dueAt} onChange={e => set('dueAt', e.target.value)} />
          <Select label="Priority" value={form.priority} onChange={e => set('priority', e.target.value)}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </Select>
          <Select label="Assigned To" value={form.assignedToId} onChange={e => set('assignedToId', e.target.value)}>
            <option value="">Unassigned</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
          {!lockedContact && (
            <Select label="Related Contact" value={form.contactId} onChange={e => set('contactId', e.target.value)}>
              <option value="">None</option>
              {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={loading}>{loading ? 'Saving…' : task ? 'Save changes' : 'Add task'}</Button>
        </div>
      </form>
    </Modal>
  );
}
