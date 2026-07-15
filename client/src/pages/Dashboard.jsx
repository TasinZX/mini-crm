import { useNavigate } from 'react-router-dom';
import { useDashboard } from '../hooks/useDashboard.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import { formatRelativeTime, formatCurrency, activityIcon, formatDateShort, isOverdue, STATUS_ORDER, STATUS_LABELS, STATUS_COLORS } from '../lib/utils.js';
import api from '../lib/api.js';

function StatCard({ label, value, sub, onClick }) {
  return (
    <div
      className={`bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5 ${onClick ? 'cursor-pointer hover:border-indigo-200 transition-colors' : ''}`}
      onClick={onClick}
    >
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-semibold text-[#111827]">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { data, loading, refetch } = useDashboard();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>;

  const { stats, myTasksDueToday, recentActivity, pipeline } = data || {};
  const firstName = user.name.split(' ')[0];

  async function completeTask(id) {
    await api.patch(`/tasks/${id}`, { completed: true });
    refetch();
  }

  const pipelineMax = Math.max(1, ...(pipeline || []).map(p => p.count));

  return (
    <div className="max-w-6xl mx-auto">
      <p className="text-sm text-gray-500 mb-5">Welcome back, <span className="font-medium text-[#111827]">{firstName}</span> 👋</p>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Contacts" value={stats?.totalContacts ?? 0} onClick={() => navigate('/contacts')} />
        <StatCard label="Open Pipeline" value={formatCurrency(stats?.pipelineValue)} sub="Value of active deals" onClick={() => navigate('/pipeline')} />
        <StatCard label="Won This Month" value={formatCurrency(stats?.wonValueThisMonth)} sub={`${stats?.wonThisMonth ?? 0} deal${stats?.wonThisMonth === 1 ? '' : 's'} closed`} />
        <StatCard label="My Tasks Due" value={stats?.myTasksDueToday ?? 0} sub={`${stats?.myOpenTasks ?? 0} open total`} onClick={() => navigate('/tasks')} />
      </div>

      {/* Pipeline breakdown */}
      <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)] p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#111827]">Pipeline</h2>
          <button onClick={() => navigate('/pipeline')} className="text-xs text-indigo-500 hover:underline">View board →</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STATUS_ORDER.map(status => {
            const p = (pipeline || []).find(x => x.status === status) || { count: 0, value: 0 };
            const c = STATUS_COLORS[status];
            return (
              <div key={status} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                  <span className="text-xs font-medium text-gray-500">{STATUS_LABELS[status]}</span>
                </div>
                <p className="text-lg font-semibold text-[#111827] leading-none">{p.count}</p>
                <p className="text-xs text-gray-400">{formatCurrency(p.value)}</p>
                <div className="h-1 rounded-full bg-gray-100 overflow-hidden">
                  <div className={`h-full ${c.dot}`} style={{ width: `${(p.count / pipelineMax) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My tasks due today */}
        <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111827]">My Tasks Due</h2>
            <button onClick={() => navigate('/tasks')} className="text-xs text-indigo-500 hover:underline">All tasks →</button>
          </div>
          <div className="divide-y divide-[#F3F4F6]">
            {!myTasksDueToday?.length ? (
              <div className="px-5 py-8 text-center">
                <div className="text-3xl mb-2">🎉</div>
                <p className="text-sm text-gray-500">You're all caught up</p>
              </div>
            ) : myTasksDueToday.map(t => (
              <div key={t.id} className="flex items-center gap-3 px-5 py-3">
                <button
                  onClick={() => completeTask(t.id)}
                  title="Mark complete"
                  className="w-5 h-5 rounded-full border-2 border-gray-300 hover:border-emerald-500 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#111827] truncate">{t.title}</p>
                  {t.contact && (
                    <button onClick={() => navigate(`/contacts/${t.contact.id}`)} className="text-xs text-indigo-500 hover:underline">
                      {t.contact.name}
                    </button>
                  )}
                </div>
                {t.dueAt && (
                  <span className={`text-xs whitespace-nowrap ${isOverdue(t.dueAt) ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                    {isOverdue(t.dueAt) ? '⚠ ' : ''}{formatDateShort(t.dueAt)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recent team activity */}
        <div className="bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
          <div className="px-5 py-4 border-b border-[#E5E7EB]">
            <h2 className="text-sm font-semibold text-[#111827]">Recent Activity</h2>
          </div>
          <div className="divide-y divide-[#F3F4F6]">
            {!recentActivity?.length ? (
              <div className="px-5 py-8 text-center"><p className="text-sm text-gray-400">No activity yet</p></div>
            ) : recentActivity.map(a => (
              <div key={a.id} className="flex items-start gap-3 px-5 py-3">
                <span className="text-base mt-0.5 flex-shrink-0">{activityIcon(a.type)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#111827] line-clamp-2">{a.description}</p>
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                    {a.user && <span>{a.user.name}</span>}
                    {a.user && a.contact && <span>·</span>}
                    {a.contact && (
                      <button onClick={() => navigate(`/contacts/${a.contact.id}`)} className="text-indigo-500 hover:underline">
                        {a.contact.name}
                      </button>
                    )}
                  </div>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0 mt-0.5">{formatRelativeTime(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
