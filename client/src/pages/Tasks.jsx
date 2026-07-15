import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTasks } from '../hooks/useTasks.js';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import TaskModal from '../components/ui/TaskModal.jsx';
import { formatDate, formatDateShort, isOverdue, PRIORITY_COLORS, getInitials, avatarColor } from '../lib/utils.js';
import api from '../lib/api.js';

function MiniAvatar({ name }) {
  if (!name) return <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] text-gray-400 flex-shrink-0" title="Unassigned">—</div>;
  return (
    <div title={name} className={`w-6 h-6 rounded-full ${avatarColor(name)} flex items-center justify-center text-[10px] font-semibold text-white flex-shrink-0`}>
      {getInitials(name)}
    </div>
  );
}

function TaskRow({ task, onToggle, onEdit, onDelete, onOpenContact }) {
  const p = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.MEDIUM;
  const overdue = !task.completed && isOverdue(task.dueAt);
  return (
    <div className="flex items-center gap-3 px-5 py-3 group">
      <button
        onClick={() => onToggle(task)}
        title={task.completed ? 'Reopen' : 'Mark complete'}
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
          task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-gray-300 hover:border-emerald-500'
        }`}
      >
        {task.completed && <span className="text-[11px] leading-none">✓</span>}
      </button>

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${task.completed ? 'text-gray-400 line-through' : 'text-[#111827]'}`}>
          {task.title}
        </p>
        {task.contact && (
          <button onClick={() => onOpenContact(task.contact.id)} className="text-xs text-indigo-500 hover:underline">
            {task.contact.name}{task.contact.businessName ? ` · ${task.contact.businessName}` : ''}
          </button>
        )}
      </div>

      {task.dueAt && (
        <span className={`text-xs whitespace-nowrap hidden sm:block ${overdue ? 'text-red-500 font-medium' : 'text-gray-500'}`}>
          {overdue ? '⚠ ' : ''}{formatDateShort(task.dueAt)}
        </span>
      )}
      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${p.bg} ${p.text} hidden sm:inline-block`}>{p.label}</span>
      <MiniAvatar name={task.assignedTo?.name} />

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onEdit(task)} title="Edit" className="w-7 h-7 rounded-[6px] hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 text-xs">✏️</button>
        <button onClick={() => onDelete(task)} title="Delete" className="w-7 h-7 rounded-[6px] hover:bg-red-50 flex items-center justify-center text-gray-400 hover:text-red-500 text-xs">🗑</button>
      </div>
    </div>
  );
}

function Section({ title, count, accent, children }) {
  return (
    <div className={`bg-white rounded-[8px] border shadow-[0_1px_3px_rgba(0,0,0,0.08)] overflow-hidden ${accent || 'border-[#E5E7EB]'}`}>
      <div className={`px-5 py-3 border-b flex items-center gap-2 ${accent ? 'bg-amber-50 border-amber-200' : 'border-[#E5E7EB]'}`}>
        <h2 className={`text-sm font-semibold ${accent ? 'text-amber-700' : 'text-[#111827]'}`}>{title}</h2>
        <span className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full ${accent ? 'text-amber-600 bg-amber-100' : 'text-gray-500 bg-gray-100'}`}>{count}</span>
      </div>
      <div className="divide-y divide-[#F3F4F6]">{children}</div>
    </div>
  );
}

export default function Tasks() {
  const navigate = useNavigate();
  const toast = useToast();
  const [scope, setScope] = useState('all');
  const { overdue, today, upcoming, noDate, completed, loading, refetch } = useTasks(scope);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [showCompleted, setShowCompleted] = useState(false);

  async function toggle(task) {
    await api.patch(`/tasks/${task.id}`, { completed: !task.completed });
    toast.success(task.completed ? 'Task reopened' : 'Task completed');
    refetch();
  }
  async function remove(task) {
    if (!confirm(`Delete task "${task.title}"?`)) return;
    await api.delete(`/tasks/${task.id}`);
    toast.info('Task deleted');
    refetch();
  }
  function edit(task) { setEditTask(task); setModalOpen(true); }
  function openContact(id) { navigate(`/contacts/${id}`); }

  const rowProps = { onToggle: toggle, onEdit: edit, onDelete: remove, onOpenContact: openContact };
  const hasOpen = overdue.length + today.length + upcoming.length + noDate.length > 0;

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex gap-1 bg-white border border-[#E5E7EB] rounded-[6px] p-1">
          {[['all', 'Everyone'], ['me', 'My tasks']].map(([v, label]) => (
            <button
              key={v}
              onClick={() => setScope(v)}
              className={`px-3 py-1 rounded-[4px] text-xs font-medium transition-colors ${
                scope === v ? 'bg-[#18181B] text-white' : 'text-gray-500 hover:text-gray-700'
              }`}
            >{label}</button>
          ))}
        </div>
        <div className="ml-auto">
          <Button onClick={() => { setEditTask(null); setModalOpen(true); }}>+ New Task</Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : (!hasOpen && !completed.length) ? (
        <EmptyState
          emoji="✅"
          title="No tasks yet"
          subtitle="Create a task or follow-up to stay on top of your deals."
          action="+ New Task"
          onAction={() => { setEditTask(null); setModalOpen(true); }}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {overdue.length > 0 && (
            <Section title="Overdue" count={overdue.length} accent>
              {overdue.map(t => <TaskRow key={t.id} task={t} {...rowProps} />)}
            </Section>
          )}
          {today.length > 0 && (
            <Section title="Due Today" count={today.length}>
              {today.map(t => <TaskRow key={t.id} task={t} {...rowProps} />)}
            </Section>
          )}
          {upcoming.length > 0 && (
            <Section title="Upcoming" count={upcoming.length}>
              {upcoming.map(t => <TaskRow key={t.id} task={t} {...rowProps} />)}
            </Section>
          )}
          {noDate.length > 0 && (
            <Section title="No due date" count={noDate.length}>
              {noDate.map(t => <TaskRow key={t.id} task={t} {...rowProps} />)}
            </Section>
          )}
          {completed.length > 0 && (
            <div>
              <button
                onClick={() => setShowCompleted(s => !s)}
                className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1.5 mb-2"
              >
                <span className={`transition-transform ${showCompleted ? 'rotate-90' : ''}`}>›</span>
                Completed ({completed.length})
              </button>
              {showCompleted && (
                <Section title="Completed" count={completed.length}>
                  {completed.map(t => <TaskRow key={t.id} task={t} {...rowProps} />)}
                </Section>
              )}
            </div>
          )}
        </div>
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditTask(null); }}
        onSaved={refetch}
        task={editTask}
      />
    </div>
  );
}
