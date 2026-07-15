import { useMembers } from '../../context/AuthContext.jsx';

// A member picker that also allows "Unassigned". Value is a userId or '' (unassigned).
export default function AssigneeSelect({ value, onChange, includeUnassigned = true, allOption = false, className = '' }) {
  const members = useMembers();
  return (
    <select
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
      className={`h-10 px-3 rounded-[6px] border border-[#E5E7EB] bg-white text-[#111827] text-sm
        focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${className}`}
    >
      {allOption && <option value="all">Everyone</option>}
      {includeUnassigned && <option value="">Unassigned</option>}
      {members.map(m => (
        <option key={m.id} value={m.id}>{m.name}</option>
      ))}
    </select>
  );
}
