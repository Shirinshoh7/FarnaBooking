import { Modal } from './Modal';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message?: string;
  confirmLabel?: string;
  variant?: 'danger' | 'default';
  loading?: boolean;
  /** Extra content below the message (e.g. a textarea for reason) */
  children?: React.ReactNode;
}

export function ConfirmDialog({
  open, onClose, onConfirm,
  title, message, confirmLabel = 'Подтвердить',
  variant = 'default', loading, children,
}: Props) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={<>
        <button className="btn-ghost min-w-[90px]" onClick={onClose} disabled={loading}>Отмена</button>
        <button
          className={`${variant === 'danger' ? 'btn-danger' : 'btn-primary'} min-w-[90px]`}
          onClick={onConfirm}
          disabled={loading}>
          {confirmLabel}
        </button>
      </>}>
      <div className="space-y-3">
        {variant === 'danger' && !children && (
          <div className="flex items-center gap-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-red-500" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <p className="text-sm font-medium text-red-700">{message}</p>
          </div>
        )}
        {(variant !== 'danger' || children) && message && (
          <p className="text-sm text-gray-500">{message}</p>
        )}
        {children}
      </div>
    </Modal>
  );
}
