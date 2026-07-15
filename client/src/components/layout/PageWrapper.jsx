export default function PageWrapper({ title, subtitle, action, children }) {
  return (
    <div className="flex-1 min-h-screen" style={{ background: '#FAFAFA' }}>
      <div className="max-w-6xl mx-auto px-6 py-8">
        {(title || action) && (
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-xl font-semibold text-[#111827]">{title}</h1>
              {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
            {action && <div>{action}</div>}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
