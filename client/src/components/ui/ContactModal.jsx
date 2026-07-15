import { useState, useEffect } from 'react';
import Modal from './Modal.jsx';
import Input, { Select } from './Input.jsx';
import Button from './Button.jsx';
import { Tag } from './Badge.jsx';
import { useMembers, useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import api from '../../lib/api.js';

const EMPTY = {
  name: '', phone: '', email: '', businessName: '',
  status: 'NEW', source: '', tags: [], dealValue: '', assignedToId: ''
};

export default function ContactModal({ isOpen, onClose, onSaved, contact }) {
  const members = useMembers();
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (contact) {
      setForm({
        name: contact.name || '',
        phone: contact.phone || '',
        email: contact.email || '',
        businessName: contact.businessName || '',
        status: contact.status || 'NEW',
        source: contact.source || '',
        tags: contact.tags || [],
        dealValue: contact.dealValue ?? '',
        assignedToId: contact.assignedToId || ''
      });
    } else {
      setForm({ ...EMPTY, assignedToId: user?.id || '' });
    }
    setTagInput('');
    setError('');
  }, [contact, isOpen, user]);

  function set(field, val) {
    setForm(f => ({ ...f, [field]: val }));
  }

  function addTag(e) {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const t = tagInput.trim().replace(/,+$/, '');
      if (t && !form.tags.includes(t)) set('tags', [...form.tags, t]);
      setTagInput('');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError('Name is required');
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        dealValue: form.dealValue === '' ? null : Number(form.dealValue),
        assignedToId: form.assignedToId || null
      };
      if (contact?.id) {
        await api.put(`/contacts/${contact.id}`, payload);
        toast.success('Contact updated');
      } else {
        await api.post('/contacts', payload);
        toast.success('Contact added');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={contact ? 'Edit Contact' : 'Add Contact'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-[6px] px-3 py-2">{error}</div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Input label="Name *" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Full name" required />
          </div>
          <Input label="Phone" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+1 555 000 0000" />
          <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="email@company.com" />
          <div className="col-span-2">
            <Input label="Business Name" value={form.businessName} onChange={e => set('businessName', e.target.value)} placeholder="Company name" />
          </div>
          <Select label="Status" value={form.status} onChange={e => set('status', e.target.value)}>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="INTERESTED">Interested</option>
            <option value="WON">Won</option>
            <option value="LOST">Lost</option>
          </Select>
          <Select label="Assigned To" value={form.assignedToId} onChange={e => set('assignedToId', e.target.value)}>
            <option value="">Unassigned</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
          <Input label="Deal Value ($)" type="number" min="0" value={form.dealValue} onChange={e => set('dealValue', e.target.value)} placeholder="0" />
          <Input label="Source" value={form.source} onChange={e => set('source', e.target.value)} placeholder="How did you find them?" />
          <div className="col-span-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Tags</label>
              <div className="min-h-[40px] px-3 py-2 rounded-[6px] border border-[#E5E7EB] bg-white flex flex-wrap gap-1.5 items-center">
                {form.tags.map(t => (
                  <Tag key={t} onRemove={() => set('tags', form.tags.filter(x => x !== t))}>{t}</Tag>
                ))}
                <input
                  className="flex-1 min-w-[80px] text-sm outline-none bg-transparent placeholder:text-gray-400"
                  placeholder="Type and press Enter…"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={addTag}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={loading}>{loading ? 'Saving…' : contact ? 'Save changes' : 'Add contact'}</Button>
        </div>
      </form>
    </Modal>
  );
}
