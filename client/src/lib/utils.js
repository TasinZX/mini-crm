import { formatDistanceToNow, format, isToday } from 'date-fns';

export function formatDate(date) {
  if (!date) return '—';
  return format(new Date(date), 'MMM d, yyyy');
}

export function formatDateShort(date) {
  if (!date) return '—';
  const d = new Date(date);
  const now = new Date();
  return format(d, d.getFullYear() === now.getFullYear() ? 'MMM d' : 'MMM d, yyyy');
}

export function formatRelativeTime(date) {
  if (!date) return '';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function toDateInputValue(date) {
  if (!date) return '';
  const d = new Date(date);
  // Local YYYY-MM-DD for <input type="date">
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatCurrency(n) {
  if (n == null || n === '') return '—';
  const num = Number(n);
  if (Number.isNaN(num)) return '—';
  return num.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function formatPhone(phone) {
  if (!phone) return '';
  return phone.replace(/[^\d+]/g, '');
}

export function isOverdue(date) {
  if (!date) return false;
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d < today;
}

export function isDueToday(date) {
  if (!date) return false;
  return isToday(new Date(date));
}

export const STATUS_ORDER = ['NEW', 'CONTACTED', 'INTERESTED', 'WON', 'LOST'];

export const STATUS_COLORS = {
  NEW:        { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' },
  CONTACTED:  { bg: 'bg-blue-100', text: 'text-blue-600', dot: 'bg-blue-500' },
  INTERESTED: { bg: 'bg-purple-100', text: 'text-purple-600', dot: 'bg-purple-500' },
  WON:        { bg: 'bg-emerald-100', text: 'text-emerald-600', dot: 'bg-emerald-500' },
  LOST:       { bg: 'bg-red-100', text: 'text-red-500', dot: 'bg-red-400' }
};

export const STATUS_LABELS = {
  NEW: 'New', CONTACTED: 'Contacted', INTERESTED: 'Interested', WON: 'Won', LOST: 'Lost'
};

export const PRIORITY_COLORS = {
  LOW:    { bg: 'bg-gray-100', text: 'text-gray-500', label: 'Low' },
  MEDIUM: { bg: 'bg-amber-100', text: 'text-amber-600', label: 'Medium' },
  HIGH:   { bg: 'bg-red-100', text: 'text-red-600', label: 'High' }
};

export const ROLE_LABELS = { OWNER: 'Owner', ADMIN: 'Admin', MEMBER: 'Member' };

export function avatarColor(name) {
  const colors = [
    'bg-indigo-500', 'bg-violet-500', 'bg-pink-500',
    'bg-rose-500', 'bg-orange-500', 'bg-amber-500',
    'bg-teal-500', 'bg-cyan-500', 'bg-sky-500'
  ];
  let hash = 0;
  const key = name || '?';
  for (let i = 0; i < key.length; i++) hash = key.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

export function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

export function activityIcon(type) {
  switch (type) {
    case 'note_added': return '📝';
    case 'status_changed': return '🔄';
    case 'task_created': return '📅';
    case 'task_completed': return '✅';
    case 'assigned': return '👤';
    case 'contact_created': return '✨';
    default: return '•';
  }
}
