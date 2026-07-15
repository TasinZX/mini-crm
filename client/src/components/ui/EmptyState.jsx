import Button from './Button.jsx';

export default function EmptyState({ emoji, title, subtitle, action, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-4">{emoji}</div>
      <h3 className="text-base font-semibold text-[#111827] mb-1">{title}</h3>
      {subtitle && <p className="text-sm text-gray-500 mb-5 max-w-xs">{subtitle}</p>}
      {action && onAction && (
        <Button onClick={onAction}>{action}</Button>
      )}
    </div>
  );
}
