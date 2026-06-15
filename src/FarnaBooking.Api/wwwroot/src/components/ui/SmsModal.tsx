import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatPhone, canonicalPhone, isValidPhone } from '../../lib/phone';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { useToast } from './Toast';

interface Props {
  open: boolean;
  onClose: () => void;
  defaultPhone?: string;
  patientName?: string;
  /** Extra context shown under the recipient, e.g. "15:30 · д-р Иванов · Кардиология" */
  appointmentInfo?: string;
}

export function SmsModal({ open, onClose, defaultPhone = '', patientName, appointmentInfo }: Props) {
  const { show } = useToast();
  const [phone, setPhone]     = useState(defaultPhone || '+992 ');
  const [message, setMessage] = useState('');
  const [errors, setErrors]   = useState<{ phone?: string; message?: string }>({});

  const MAX = 160;

  /* Re-sync every time the modal opens with a (potentially new) patient */
  useEffect(() => {
    if (open) {
      setPhone(defaultPhone || '+992 ');
      setMessage('');
      setErrors({});
    }
  }, [open, defaultPhone]);

  const send = useMutation({
    mutationFn: () =>
      api.post('/sms/send', { phone: canonicalPhone(phone), message: message.trim() }),
    onSuccess: () => {
      show('SMS отправлено', 'success');
      setMessage('');
      onClose();
    },
    onError: (e: any) => {
      show(e?.response?.data?.error ?? 'Ошибка отправки', 'error');
    },
  });

  function submit() {
    const errs: typeof errors = {};
    if (!isValidPhone(phone))           errs.phone   = 'Формат: +992 XXX XXX XXX';
    if (!message.trim())                errs.message = 'Введите текст сообщения';
    if (message.trim().length > MAX)    errs.message = `Максимум ${MAX} символов`;
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    send.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Отправить SMS"
      footer={<>
        <button className="btn-ghost" onClick={onClose}>Отмена</button>
        <button className="btn-primary" onClick={submit} disabled={send.isPending}>
          {send.isPending ? <Spinner /> : 'Отправить'}
        </button>
      </>}
    >
      <div className="space-y-3">
        {/* Recipient banner — shown when opened from an appointment card */}
        {patientName && (
          <div className="rounded-xl bg-primary-light border border-primary/20 px-3 py-2.5 space-y-0.5">
            <p className="text-[11px] font-medium text-primary uppercase tracking-wide">Получатель</p>
            <p className="font-semibold text-ink">{patientName}</p>
            <p className="text-xs text-muted">{phone}</p>
            {appointmentInfo && (
              <p className="text-xs text-muted pt-0.5 border-t border-primary/10 mt-1">{appointmentInfo}</p>
            )}
          </div>
        )}

        {/* Phone — editable in case of correction */}
        <div>
          <label className="label">
            Номер телефона
            {!patientName && <span className="text-muted font-normal ml-1">(произвольный)</span>}
          </label>
          <input
            className={`input ${errors.phone ? 'input-error' : ''}`}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={phone}
            onChange={(e) => { setPhone(formatPhone(e.target.value)); setErrors((p) => ({ ...p, phone: undefined })); }}
          />
          {errors.phone && <p className="field-error">{errors.phone}</p>}
        </div>

        {/* Message */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">Текст сообщения</label>
            <span className={`text-xs ${message.length > MAX ? 'text-error' : 'text-muted'}`}>
              {message.length}/{MAX}
            </span>
          </div>
          <textarea
            className={`input resize-none h-28 ${errors.message ? 'input-error' : ''}`}
            placeholder="Введите текст SMS…"
            value={message}
            onChange={(e) => { setMessage(e.target.value); setErrors((p) => ({ ...p, message: undefined })); }}
          />
          {errors.message && <p className="field-error">{errors.message}</p>}
        </div>

        {/* Quick templates */}
        <div>
          <p className="text-xs text-muted mb-1.5">Быстрые шаблоны:</p>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => { setMessage(t.text(patientName)); setErrors((p) => ({ ...p, message: undefined })); }}
                className="rounded-full border border-border bg-white px-2.5 py-1 text-xs text-ink hover:border-primary hover:text-primary transition-colors">
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

const TEMPLATES: { label: string; text: (name?: string) => string }[] = [
  {
    label: 'Напоминание',
    text: (n) => `Здравствуйте${n ? `, ${n}` : ''}! Напоминаем о вашем приёме в Farna Euroclinic. Пожалуйста, не опаздывайте.`,
  },
  {
    label: 'Результаты готовы',
    text: (n) => `Здравствуйте${n ? `, ${n}` : ''}! Ваши результаты анализов готовы. Позвоните нам: +992 016 505050.`,
  },
  {
    label: 'Перенос приёма',
    text: (n) => `Здравствуйте${n ? `, ${n}` : ''}! Ваш приём перенесён. Для уточнения нового времени позвоните: +992 016 505050.`,
  },
  {
    label: 'Подтверждение',
    text: (n) => `Здравствуйте${n ? `, ${n}` : ''}! Ваша запись подтверждена. Ждём вас в Farna Euroclinic!`,
  },
];
