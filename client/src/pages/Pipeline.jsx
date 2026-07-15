import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext, DragOverlay, closestCenter,
  PointerSensor, useSensor, useSensors, useDroppable, useDraggable
} from '@dnd-kit/core';
import { useToast } from '../context/ToastContext.jsx';
import { STATUS_COLORS, formatCurrency, getInitials, avatarColor } from '../lib/utils.js';
import api from '../lib/api.js';

const COLUMNS = [
  { id: 'NEW', label: 'New' },
  { id: 'CONTACTED', label: 'Contacted' },
  { id: 'INTERESTED', label: 'Interested' },
  { id: 'WON', label: 'Won' },
  { id: 'LOST', label: 'Lost' }
];

function KanbanCard({ contact, isDragging }) {
  const navigate = useNavigate();
  return (
    <div className={`bg-white rounded-[8px] border border-[#E5E7EB] p-3 cursor-grab shadow-[0_1px_3px_rgba(0,0,0,0.08)] ${isDragging ? 'opacity-50 rotate-1 shadow-lg' : 'hover:border-indigo-200'} transition-all`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-[#111827] leading-snug">{contact.name}</p>
        {contact.assignedTo && (
          <div title={contact.assignedTo.name} className={`w-5 h-5 rounded-full ${avatarColor(contact.assignedTo.name)} flex items-center justify-center text-[9px] font-semibold text-white flex-shrink-0`}>
            {getInitials(contact.assignedTo.name)}
          </div>
        )}
      </div>
      {contact.businessName && <p className="text-xs text-gray-400 mt-0.5">{contact.businessName}</p>}
      {contact.dealValue != null && <p className="text-xs font-medium text-emerald-600 mt-1.5">{formatCurrency(contact.dealValue)}</p>}
      <button
        onClick={e => { e.stopPropagation(); navigate(`/contacts/${contact.id}`); }}
        onPointerDown={e => e.stopPropagation()}
        className="mt-2 text-xs text-indigo-500 hover:underline"
      >Open →</button>
    </div>
  );
}

function DraggableCard({ contact }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: contact.id, data: { contact } });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners}>
      <KanbanCard contact={contact} isDragging={isDragging} />
    </div>
  );
}

function DroppableColumn({ column, contacts }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const c = STATUS_COLORS[column.id];
  const total = contacts.reduce((sum, x) => sum + (x.dealValue || 0), 0);
  return (
    <div className={`flex-1 min-w-[220px] max-w-[280px] flex flex-col rounded-[8px] border transition-colors ${isOver ? 'border-indigo-300 bg-indigo-50' : 'border-[#E5E7EB] bg-[#F9FAFB]'}`}>
      <div className="px-3 py-3 border-b border-[#E5E7EB]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#111827] uppercase tracking-wide">{column.label}</span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${c.bg} ${c.text}`}>{contacts.length}</span>
        </div>
        {total > 0 && <p className="text-xs text-gray-400 mt-1">{formatCurrency(total)}</p>}
      </div>
      <div ref={setNodeRef} className="flex flex-col gap-2 p-2 flex-1 min-h-[120px]">
        {contacts.map(c => <DraggableCard key={c.id} contact={c} />)}
      </div>
    </div>
  );
}

export default function Pipeline() {
  const toast = useToast();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  useEffect(() => {
    api.get('/contacts', { params: { limit: 500 } }).then(r => {
      setContacts(r.data.contacts);
      setLoading(false);
    });
  }, []);

  const getColumn = status => contacts.filter(c => c.status === status);

  async function handleDragEnd(event) {
    const { active: dragActive, over } = event;
    setActive(null);
    if (!over || !dragActive) return;
    const newStatus = over.id;
    const contact = contacts.find(c => c.id === dragActive.id);
    if (!contact || contact.status === newStatus) return;

    setContacts(cs => cs.map(c => c.id === dragActive.id ? { ...c, status: newStatus } : c));
    try {
      await api.put(`/contacts/${dragActive.id}`, { status: newStatus });
      if (newStatus === 'WON') toast.success(`${contact.name} marked as Won 🎉`);
    } catch {
      setContacts(cs => cs.map(c => c.id === dragActive.id ? { ...c, status: contact.status } : c));
      toast.error('Failed to move contact');
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>;

  const activeContact = active ? contacts.find(c => c.id === active) : null;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={e => setActive(e.active.id)} onDragEnd={handleDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {COLUMNS.map(col => <DroppableColumn key={col.id} column={col} contacts={getColumn(col.id)} />)}
      </div>
      <DragOverlay>{activeContact && <KanbanCard contact={activeContact} />}</DragOverlay>
    </DndContext>
  );
}
