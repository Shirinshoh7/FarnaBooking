import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; message: string; }
interface ToastCtx { show: (message: string, kind?: ToastKind) => void; }

const Ctx = createContext<ToastCtx>({ show: () => {} });
export function useToast() { return useContext(Ctx); }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const show = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={
            'min-w-[240px] rounded-card px-4 py-3 text-sm font-medium text-white shadow-lg ' +
            (t.kind === 'success' ? 'bg-primary' : t.kind === 'error' ? 'bg-red-500' : 'bg-ink')
          }>{t.message}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
