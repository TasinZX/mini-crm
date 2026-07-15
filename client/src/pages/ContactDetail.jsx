import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useContact } from '../hooks/useContacts.js';
import { useContactTasks } from '../hooks/useTasks.js';
import { useMembers } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Tag } from '../components/ui/Badge.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import { Select, Textarea } from '../components/ui/Input.jsx';
import TaskModal from '../components/ui/TaskModal.jsx';
import { formatDate, formatDateShort, formatRelativeTime, formatPhone, formatCurrency, activityIcon, isOverdue, PRIORITY_COLORS } from '../lib/utils.js';
import api from '../lib/api.js';

export default function ContactDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const members = useMembers();
  const { contact, loading, refetch } = useContact(id);
  const { tasks, refetch: refetchTasks } = useContactTasks(id);
  const [activities, setActivities] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [editField, setEditField] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  function loadActivities() {
    api.get(`/contacts/${id}/activities`).then(r => setActivities(r.data.activities)).catch(() => {});
  }
  useEffect(() => { if (id) loadActivities(); }, [id]);

  async function saveNote() {
    if (!noteText.trim()) return;
    setSaving(true);
    try {
      await api.post(`/contacts/${id}/notes`, { text: noteText.trim() });
      setNoteText('');
      toast.success('Note added');
      loadActivities();
    } finally {
      setSaving(false);
    }
  }

  async function updateField(field, value) {
    await api.put(`/contacts/${id}`, { [field]: value });
    refetch();
    loadActivities();
    setEditField(null);
  }

  async function updateStatus(status) {
    await api.put(`/contacts/${id}`, { status });
    toast.success('Status updated');
    refetch();
    loadActivities();
  }

  async function updateAssignee(assignedToId) {
    await api.put(`/contacts/${id}`, { assignedToId: assignedToId || null });
    toast.success('Assignment updated');
    refetch();
    loadActivities();
  }

  async function toggleTask(t) {
    await api.patch(`/tasks/${t.id}`, { completed: !t.completed });
    refetchTasks();
    refetch();
    loadActivities();
  }

  function addTag(e) {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const t = tagInput.trim().replace(/,+$/, '');
      const tags = [...(contact.tags || [])];
      if (!tags.includes(t)) updateField('tags', [...tags, t]);
      setTagInput('');
    }
  }
  function removeTag(t) {
    updateField('tags', (contact.tags || []).filter(x => x !== t));
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>;
  if (!contact) return <div className="text-center py-16 text-gray-400">Contact not found</div>;

  const notes = activities.filter(a => a.type === 'note_added');
  const openTasks = tasks.filter(t => !t.completed);
  const doneTasks = tasks.filter(t => t.completed);

  return (
    <div>
      <button onClick={() => navigate('/contacts')} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
        ← Back to contacts
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left column */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Header card */}
          <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5">
            <div className="flex items-start gap-4">
              <Avatar name={contact.name} size="lg" />
              <div className="flex-1 min-w-0">
                <h1 className="text-lg font-semibold text-[#111827]">{contact.name}</h1>
                {contact.businessName && <p className="text-sm text-gray-500">{contact.businessName}</p>}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Select value={contact.status} onChange={e => updateStatus(e.target.value)} className="h-8 text-xs py-0 w-auto">
                    <option value="NEW">New</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="INTERESTED">Interested</option>
                    <option value="WON">Won</option>
                    <option value="LOST">Lost</option>
                  </Select>
                  <Select value={contact.assignedToId || ''} onChange={e => updateAssignee(e.target.value)} className="h-8 text-xs py-0 w-auto">
                    <option value="">Unassigned</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex gap-2 mt-4 flex-wrap">
              {contact.phone && <Button size="sm" variant="secondary" onClick={() => window.open(`tel:${contact.phone}`)}>📞 Call</Button>}
              {contact.phone && <Button size="sm" variant="secondary" onClick={() => window.open(`https://wa.me/${formatPhone(contact.phone)}`, '_blank')}>💬 WhatsApp</Button>}
              {contact.email && <Button size="sm" variant="secondary" onClick={() => window.open(`mailto:${contact.email}`)}>✉️ Email</Button>}
            </div>
          </div>

          {/* Details card */}
          <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5">
            <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-4">Details</h2>
            <div className="flex flex-col gap-3">
              <DetailRow label="Phone" value={contact.phone} field="phone" editField={editField} setEditField={setEditField} onSave={updateField} />
              <DetailRow label="Email" value={contact.email} field="email" editField={editField} setEditField={setEditField} onSave={updateField} />
              <DetailRow label="Source" value={contact.source} field="source" editField={editField} setEditField={setEditField} onSave={updateField} />
              <DetailRow label="Deal Value" value={contact.dealValue} display={contact.dealValue != null ? formatCurrency(contact.dealValue) : null} field="dealValue" type="number" editField={editField} setEditField={setEditField} onSave={updateField} />
              <DetailRow label="Last Contacted" display={formatDate(contact.lastContactedAt)} readOnly />
              <DetailRow label="Next Follow-up" display={contact.nextFollowupAt ? formatDate(contact.nextFollowupAt) : 'None — add a task below'} readOnly />
              {/* Tags */}
              <div className="flex items-start gap-3">
                <span className="text-xs text-gray-400 w-28 flex-shrink-0 mt-1.5">Tags</span>
                <div className="flex flex-wrap gap-1.5 flex-1 items-center">
                  {(contact.tags || []).map(t => <Tag key={t} onRemove={() => removeTag(t)}>{t}</Tag>)}
                  <input className="text-sm outline-none bg-transparent placeholder:text-gray-400 w-24" placeholder="Add tag…" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={addTag} />
                </div>
              </div>
            </div>
          </div>

          {/* Tasks card */}
          <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Tasks & Follow-ups</h2>
              <Button size="sm" variant="secondary" onClick={() => setTaskModalOpen(true)}>+ Add task</Button>
            </div>
            {!tasks.length ? (
              <p className="text-sm text-gray-400">No tasks yet. Add a follow-up to stay on track.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {[...openTasks, ...doneTasks].map(t => {
                  const p = PRIORITY_COLORS[t.priority] || PRIORITY_COLORS.MEDIUM;
                  const overdue = !t.completed && isOverdue(t.dueAt);
                  return (
                    <div key={t.id} className="flex items-center gap-2.5 py-1.5">
                      <button onClick={() => toggleTask(t)}
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${t.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-gray-300 hover:border-emerald-500'}`}>
                        {t.completed && <span className="text-[11px] leading-none">✓</span>}
                      </button>
                      <span className={`text-sm flex-1 ${t.completed ? 'text-gray-400 line-through' : 'text-[#111827]'}`}>{t.title}</span>
                      {t.dueAt && <span className={`text-xs whitespace-nowrap ${overdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>{formatDateShort(t.dueAt)}</span>}
                      {!t.completed && <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${p.bg} ${p.text}`}>{p.label}</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notes card */}
          <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5">
            <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-4">Notes</h2>
            <div className="flex flex-col gap-2">
              <Textarea placeholder="Add a note…  (⌘/Ctrl + Enter to save)" rows={3} value={noteText} onChange={e => setNoteText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveNote(); }} />
              <div className="flex justify-end">
                <Button size="sm" onClick={saveNote} disabled={saving || !noteText.trim()}>{saving ? 'Saving…' : 'Save note'}</Button>
              </div>
            </div>
            {notes.length > 0 && (
              <div className="mt-4 flex flex-col gap-3 divide-y divide-[#F3F4F6]">
                {notes.map(n => (
                  <div key={n.id} className="pt-3 first:pt-0">
                    <p className="text-xs text-gray-400 mb-1">{n.user?.name ? `${n.user.name} · ` : ''}{formatRelativeTime(n.createdAt)}</p>
                    <p className="text-sm text-[#111827] whitespace-pre-wrap">{n.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: activity timeline */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5 sticky top-6">
            <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-4">Activity</h2>
            {activities.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No activity yet</p>
            ) : (
              <div className="flex flex-col gap-0">
                {activities.map((a, i) => (
                  <div key={a.id} className="flex gap-3 pb-4 relative">
                    {i < activities.length - 1 && <div className="absolute left-[14px] top-7 bottom-0 w-px bg-[#E5E7EB]" />}
                    <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-sm flex-shrink-0 z-10">{activityIcon(a.type)}</div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className="text-sm text-[#111827] leading-snug">{a.description}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{a.user?.name ? `${a.user.name} · ` : ''}{formatRelativeTime(a.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSaved={() => { refetchTasks(); refetch(); loadActivities(); }}
        lockedContact={{ id: contact.id, name: contact.name }}
      />
    </div>
  );
}

function DetailRow({ label, value, display, field, editField, setEditField, onSave, readOnly, type = 'text' }) {
  if (readOnly) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-xs text-gray-400 w-28 flex-shrink-0">{label}</span>
        <span className="text-sm text-[#111827]">{display || <span className="text-gray-400">—</span>}</span>
      </div>
    );
  }
  const isEditing = editField === field;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-400 w-28 flex-shrink-0">{label}</span>
      {isEditing ? (
        <div className="flex items-center gap-2 flex-1">
          <input
            type={type}
            className="h-8 px-2 text-sm rounded-[6px] border border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 flex-1"
            defaultValue={value ?? ''}
            onBlur={e => onSave(field, e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') setEditField(null); }}
            autoFocus
          />
          <button onClick={() => setEditField(null)} className="text-xs text-gray-400 hover:text-gray-600">✕</button>
        </div>
      ) : (
        <button onClick={() => setEditField(field)} className="text-sm text-[#111827] hover:text-indigo-600 flex-1 text-left">
          {display || value || <span className="text-gray-400 italic">Add {label.toLowerCase()}…</span>}
        </button>
      )}
    </div>
  );
}
