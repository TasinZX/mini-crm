import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import api from '../../lib/api.js';
import { getInitials } from '../../lib/utils.js';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '▦' },
  { to: '/contacts', label: 'Contacts', icon: '👥' },
  { to: '/pipeline', label: 'Pipeline', icon: '⬡' },
  { to: '/tasks', label: 'Tasks', icon: '✓', badgeKey: 'dueTasks' },
  { to: '/team', label: 'Team', icon: '⚑' },
  { to: '/settings', label: 'Settings', icon: '⚙' }
];

export default function Sidebar({ user }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [dueTasks, setDueTasks] = useState(0);

  // Refresh the "due tasks" badge whenever the route changes so it reflects
  // completions/creations made elsewhere in the app.
  useEffect(() => {
    api.get('/tasks', { params: { scope: 'me' } })
      .then(r => setDueTasks((r.data.overdue?.length || 0) + (r.data.today?.length || 0)))
      .catch(() => {});
  }, [location.pathname]);

  async function handleLogout() {
    try { await api.post('/auth/logout'); } catch {}
    window.location.href = '/login';
  }

  const badges = { dueTasks };

  return (
    <aside className="fixed left-0 top-0 h-screen w-[220px] bg-white border-r border-[#E5E7EB] flex flex-col z-40">
      {/* Logo / workspace */}
      <div className="px-5 py-5 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-[#18181B] rounded-[6px] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {getInitials(user?.workspace?.name || 'C').slice(0, 1)}
          </div>
          <span className="text-sm font-semibold text-[#111827] truncate">
            {user?.workspace?.name || 'Mini CRM'}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
        {NAV.map(item => {
          const badge = item.badgeKey ? badges[item.badgeKey] : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-[6px] text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600 font-medium'
                    : 'text-[#6B7280] hover:text-[#111827] hover:bg-gray-50'
                }`
              }
            >
              <span className="text-base leading-none w-4 text-center">{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {badge > 0 && (
                <span className="text-[10px] font-semibold bg-red-500 text-white rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
                  {badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-[#E5E7EB]">
        <button
          onClick={() => navigate('/settings')}
          className="w-full flex items-center gap-2.5 px-2 mb-2 hover:bg-gray-50 rounded-[6px] py-1.5 transition-colors text-left"
        >
          <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-600 flex-shrink-0">
            {user?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#111827] truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{user?.email}</p>
          </div>
        </button>
        <button
          onClick={handleLogout}
          className="w-full text-left px-3 py-1.5 text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-[6px] transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
