import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { Switch } from '../../components/ui/Switch';
import { useToast } from '../../components/ui/Toast';
import type { SmsSetting, SmsLogRow } from '../../lib/types';

const TYPE_LABELS: Record<string, string> = {
  booking_confirmed: 'Подтверждение клиенту',
  reminder:          'Напоминание клиенту',
  cancelled:         'Отмена клиенту',
  rescheduled:       'Перенос клиенту',
  doctor_new:        'Новая запись — врачу',
  consultant_new:    'Новая запись — консультанту',
};

function renderPreview(template: string): string {
  return template
    .replace('{doctor}', 'Иванова А.П.')
    .replace('{date}', '15.06.2025')
    .replace('{time}', '11:30')
    .replace('{client_name}', 'Камолов С.')
    .replace('{new_date}', '16.06.2025')
    .replace('{new_time}', '14:00');
}

export default function SmsPage() {
  const qc = useQueryClient();
  const { show } = useToast();

  const { data: settings, isLoading } = useQuery<SmsSetting[]>({
    queryKey: ['admin-sms-settings'],
    queryFn: () => api.get('/admin/sms-settings').then((r) => r.data),
  });
  const { data: log } = useQuery<SmsLogRow[]>({
    queryKey: ['admin-sms-log'],
    queryFn: () => api.get('/admin/sms-log').then((r) => r.data),
  });

  const [local, setLocal] = useState<SmsSetting[]>([]);
  useEffect(() => { if (settings) setLocal(settings); }, [settings]);

  const save = useMutation({
    mutationFn: () => api.put('/admin/sms-settings', local),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-sms-settings'] }); show('Настройки сохранены', 'success'); },
    onError: () => show('Ошибка', 'error'),
  });

  function update(smsType: string, patch: Partial<SmsSetting>) {
    setLocal((prev) => prev.map((s) => s.smsType === smsType ? { ...s, ...patch } : s));
  }

  if (isLoading) return <FullSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">SMS-настройки</h1>
        <button className="btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>Сохранить</button>
      </div>

      <div className="space-y-4">
        {local.map((s) => (
          <div key={s.smsType} className="card space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-medium text-ink">{TYPE_LABELS[s.smsType] ?? s.smsType}</p>
              <Switch checked={s.isEnabled} onChange={(v) => update(s.smsType, { isEnabled: v })} label={s.isEnabled ? 'Включено' : 'Выключено'} />
            </div>
            <div>
              <label className="label">Шаблон</label>
              <textarea className="input" rows={2} value={s.templateText}
                onChange={(e) => update(s.smsType, { templateText: e.target.value })} />
              <p className="mt-1 text-xs text-muted">Переменные: {'{doctor} {date} {time} {client_name} {new_date} {new_time}'}</p>
            </div>
            <div className="rounded-card bg-primary-light p-3 text-sm text-primary">
              <span className="font-medium">Превью: </span>{renderPreview(s.templateText)}
            </div>
          </div>
        ))}
      </div>

      {/* SMS Log */}
      <div className="card">
        <h2 className="mb-3 font-semibold text-ink">Лог SMS</h2>

        {/* Mobile cards */}
        <div className="sm:hidden space-y-2">
          {log?.map((r) => (
            <div key={r.id} className="rounded-xl border border-border p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm text-ink">{r.recipientPhone}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium shrink-0 ${r.status === 'sent' ? 'bg-primary-light text-primary' : 'bg-red-50 text-red-600'}`}>
                  {r.status === 'sent' ? 'Отправлено' : 'Ошибка'}
                </span>
              </div>
              <p className="text-xs text-muted line-clamp-2">{r.messageText}</p>
              <p className="text-xs text-muted">{new Date(r.sentAt).toLocaleString('ru')} · {TYPE_LABELS[r.smsType] ?? r.smsType}</p>
            </div>
          ))}
          {!log?.length && <p className="py-8 text-center text-muted text-sm">Лог пуст</p>}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-muted">
              <th className="py-2 pr-4">Дата</th>
              <th className="py-2 pr-4">Получатель</th>
              <th className="py-2 pr-4 hidden md:table-cell">Тип</th>
              <th className="py-2 pr-4">Статус</th>
              <th className="py-2">Текст</th>
            </tr></thead>
            <tbody>
              {log?.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4 text-muted whitespace-nowrap text-xs">{new Date(r.sentAt).toLocaleString('ru')}</td>
                  <td className="py-2 pr-4 font-mono">{r.recipientPhone}</td>
                  <td className="py-2 pr-4 text-muted hidden md:table-cell">{TYPE_LABELS[r.smsType] ?? r.smsType}</td>
                  <td className="py-2 pr-4">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.status === 'sent' ? 'bg-primary-light text-primary' : 'bg-red-50 text-red-600'}`}>
                      {r.status === 'sent' ? 'Отправлено' : 'Ошибка'}
                    </span>
                  </td>
                  <td className="py-2 max-w-xs truncate text-muted">{r.messageText}</td>
                </tr>
              ))}
              {!log?.length && <tr><td colSpan={5} className="py-8 text-center text-muted">Лог пуст</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
