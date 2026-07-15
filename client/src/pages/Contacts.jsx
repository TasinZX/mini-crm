import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContacts } from '../hooks/useContacts.js';
import { useMembers } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ContactModal from '../components/ui/ContactModal.jsx';
import { formatDate, formatPhone, formatCurrency, isOverdue, getInitials, avatarColor } from '../lib/utils.js';
import api from '../lib/api.js';

const STATUSES = ['ALL', 'NEW', 'CONTACTED', 'INTERESTED', 'WON', 'LOST'];

function MiniAvatar({ name }) {
  if (!name) return <span className="text-xs text-gray-400">—</span>;
  return (
    <div title={name} className={`w-7 h-7 rounded-full ${avatarColor(name)} flex items-center justify-center text-[10px] font-semibold text-white`}>
      {getInitials(name)}
    </div>
  );
}

export default function Contacts() {
  const navigate = useNavigate();
  const toast = useToast();
  const members = useMembers();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [assignee, setAssignee] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editContact, setEditContact] = useState(null);

  // Debounce the search box so we don't refetch on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { contacts, total, loading, refetch } = useContacts({
    search: search || undefined,
    status: status === 'ALL' ? undefined : status,
    assignee
  });

  async function handleDelete(id, name) {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
    await api.delete(`/contacts/${id}`);
    toast.info(`${name} deleted`);
    refetch();
  }

  const filtered = search || status !== 'ALL' || assignee !== 'all';

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            className="w-full h-10 pl-9 pr-3 rounded-[6px] border border-[#E5E7EB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Search by name, email, phone, business…"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
        </div>
        <select
          value={assignee}
          onChange={e => setAssignee(e.target.value)}
          className="h-10 px-3 rounded-[6px] border border-[#E5E7EB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">Everyone</option>
          <option value="me">My contacts</option>
          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <Button onClick={() => { setEditContact(null); setModalOpen(true); }}>+ Add Contact</Button>
      </div>

      {/* Status filter pills */}
      <div className="flex gap-1 bg-white border border-[#E5E7EB] rounded-[6px] p-1 mb-5 w-fit">
        {STATUSES.map(s => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`px-3 py-1 rounded-[4px] text-xs font-medium transition-colors ${
              status === s ? 'bg-[#18181B] text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : !contacts.length ? (
        <EmptyState
          emoji="👥"
          title={filtered ? 'No contacts found' : 'No contacts yet'}
          subtitle={filtered ? 'Try adjusting your search or filters' : 'Add your first contact to get started'}
          action={!filtered ? '+ Add Contact' : undefined}
          onAction={() => { setEditContact(null); setModalOpen(true); }}
        />
      ) : (
        <>
          <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] overflow-hidden">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#E5E7EB]">
                    {['Name', 'Business', 'Status', 'Owner', 'Value', 'Follow-up', ''].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {contacts.map(c => (
                    <tr key={c.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-4 py-3">
                        <button onClick={() => navigate(`/contacts/${c.id}`)} className="flex items-center gap-2.5 text-left">
                          <Avatar name={c.name} size="sm" />
                          <span className="text-sm font-medium text-[#111827] hover:text-indigo-600">{c.name}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">{c.businessName || '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3"><MiniAvatar name={c.assignedTo?.name} /></td>
                      <td className="px-4 py-3 text-sm text-gray-600">{c.dealValue != null ? formatCurrency(c.dealValue) : '—'}</td>
                      <td className="px-4 py-3">
                        {c.nextFollowupAt ? (
                          <span className={`text-sm font-medium ${isOverdue(c.nextFollowupAt) ? 'text-red-500' : 'text-gray-600'}`}>
                            {isOverdue(c.nextFollowupAt) ? '⚠ ' : ''}{formatDate(c.nextFollowupAt)}
                          </span>
                        ) : <span className="text-sm text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end opacity-60 group-hover:opacity-100 transition-opacity">
                          {c.phone && (
                            <button title="WhatsApp" onClick={() => window.open(`https://wa.me/${formatPhone(c.phone)}`, '_blank')}
                              className="w-8 h-8 rounded-[6px] hover:bg-green-50 flex items-center justify-center text-gray-400 hover:text-green-600">💬</button>
                          )}
                          {c.phone && (
                            <button title="Call" onClick={() => window.open(`tel:${c.phone}`)}
                              className="w-8 h-8 rounded-[6px] hover:bg-blue-50 flex items-center justify-center text-gray-400 hover:text-blue-600">📞</button>
                          )}
                          <button title="Edit" onClick={() => { setEditContact(c); setModalOpen(true); }}
                            className="w-8 h-8 rounded-[6px] hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 text-xs">✏️</button>
                          <button title="Delete" onClick={() => handleDelete(c.id, c.name)}
                            className="w-8 h-8 rounded-[6px] hover:bg-red-50 flex items-center justify-center text-gray-400 hover:text-red-500">🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-[#F3F4F6]">
              {contacts.map(c => (
                <div key={c.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={c.name} />
                    <div className="flex-1 min-w-0" onClick={() => navigate(`/contacts/${c.id}`)}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[#111827] truncate">{c.name}</p>
                        <StatusBadge status={c.status} />
                      </div>
                      {c.businessName && <p className="text-xs text-gray-500 mt-0.5">{c.businessName}</p>}
                      <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                        {c.dealValue != null && <span>{formatCurrency(c.dealValue)}</span>}
                        {c.assignedTo && <span>· {c.assignedTo.name}</span>}
                      </div>
                      {c.nextFollowupAt && (
                        <p className={`text-xs mt-1 ${isOverdue(c.nextFollowupAt) ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                          Follow-up: {formatDate(c.nextFollowupAt)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/contacts/${c.id}`)}>View</Button>
                    {c.phone && <Button size="sm" variant="ghost" onClick={() => window.open(`https://wa.me/${formatPhone(c.phone)}`, '_blank')}>💬</Button>}
                    {c.phone && <Button size="sm" variant="ghost" onClick={() => window.open(`tel:${c.phone}`)}>📞</Button>}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-3">{total} contact{total !== 1 ? 's' : ''}</p>
        </>
      )}

      <ContactModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditContact(null); }}
        onSaved={refetch}
        contact={editContact}
      />
    </div>
  );
}
