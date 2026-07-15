import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

let idSeq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback(id => {
    setToasts(ts => ts.filter(t => t.id !== id));
  }, []);

  const push = useCallback((message, type = 'success') => {
    const id = ++idSeq;
    setToasts(ts => [...ts, { id, message, type }]);
    setTimeout(() => remove(id), 3500);
  }, [remove]);

  const toast = {
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error'),
    info: (m) => push(m, 'info')
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-[320px] max-w-[calc(100vw-2rem)]">
        {toasts.map(t => (
          <div
            key={t.id}
            role="status"
            className={`flex items-start gap-2.5 px-4 py-3 rounded-[8px] shadow-lg border text-sm animate-[slideIn_0.15s_ease-out] ${
              t.type === 'error'
                ? 'bg-white border-red-200 text-red-700'
                : t.type === 'info'
                ? 'bg-white border-[#E5E7EB] text-[#111827]'
                : 'bg-white border-emerald-200 text-emerald-700'
            }`}
          >
            <span className="mt-px flex-shrink-0">
              {t.type === 'error' ? '⚠️' : t.type === 'info' ? 'ℹ️' : '✅'}
            </span>
            <span className="flex-1 leading-snug">{t.message}</span>
            <button onClick={() => remove(t.id)} className="text-gray-300 hover:text-gray-500 leading-none">×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
