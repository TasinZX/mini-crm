export default function Button({
  children, variant = 'primary', size = 'md',
  className = '', disabled, ...props
}) {
  const base = 'inline-flex items-center gap-2 font-medium rounded-[6px] transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base'
  };
  const variants = {
    primary: 'bg-[#18181B] text-white hover:bg-[#27272A]',
    secondary: 'border border-[#E5E7EB] bg-white text-[#111827] hover:bg-gray-50',
    ghost: 'text-[#6B7280] hover:text-[#111827] hover:bg-gray-100',
    danger: 'bg-red-500 text-white hover:bg-red-600',
    accent: 'bg-indigo-500 text-white hover:bg-indigo-600'
  };
  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
