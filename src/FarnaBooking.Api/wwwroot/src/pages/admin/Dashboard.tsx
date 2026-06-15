import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { humanDate, humanDateTime } from '../../lib/date';
import type { Appointment } from '../../lib/types';
import { SmsModal } from '../../components/ui/SmsModal';

interface Stats {
  today: number; week: number; month: number; cancellationRate: number;
  perDoctor: { doctorId: number; doctorName: string; count: number }[];
}

const IconPhone = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.58 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
);
const IconWhatsApp = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
);
const IconSms = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
);

function waLink(phone: string) {
  return `https://wa.me/${phone.replace(/[^\d]/g, '')}`;
}

export default function Dashboard() {
  const [filterDate, setFilterDate]     = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [smsOpen, setSmsOpen]           = useState(false);
  const [smsPhone, setSmsPhone]         = useState('');
  const [smsPatient, setSmsPatient]     = useState('');
  const [smsInfo, setSmsInfo]           = useState('');
  const qc = useQueryClient();
  const { show } = useToast();

  const { data: stats, isLoading: sLoading } = useQuery<Stats>({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats').then((r) => r.data),
  });
  const { data: apptsResp, isLoading: aLoading } = useQuery<{ data: Appointment[]; total: number }>({
    queryKey: ['admin-appointments', filterDate, filterStatus],
    queryFn: () => api.get('/admin/appointments', { params: {
      date: filterDate || undefined, status: filterStatus || undefined,
    }}).then((r) => r.data),
  });
  const appts = apptsResp?.data;

  const cancelMut = useMutation({
    mutationFn: (id: number) => api.patch(`/admin/appointments/${id}`, { action: 'cancel' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-appointments'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      show('Запись отменена', 'success');
    },
    onError: () => show('Ошибка при отмене', 'error'),
  });

  const completeMut = useMutation({
    mutationFn: (id: number) => api.patch(`/admin/appointments/${id}`, { action: 'complete' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-appointments'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      show('Запись завершена', 'success');
    },
    onError: () => show('Ошибка при завершении', 'error'),
  });

  function openSms(phone: string, name: string, info: string) {
    setSmsPhone(phone); setSmsPatient(name); setSmsInfo(info); setSmsOpen(true);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl sm:text-2xl font-bold text-ink">Дашборд</h1>

      {/* ── Stats ── */}
      {sLoading ? <FullSpinner /> : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Сегодня"   value={stats?.today ?? 0} color="primary" />
          <StatCard label="За неделю" value={stats?.week ?? 0} color="blue" />
          <StatCard label="За месяц"  value={stats?.month ?? 0} color="indigo" />
          <StatCard label="% отмен"   value={`${stats?.cancellationRate ?? 0}%`} color="rose" />
        </div>
      )}

      {/* ── Per-doctor ── */}
      {stats?.perDoctor && stats.perDoctor.length > 0 && (
        <div className="card">
          <h2 className="mb-3 font-semibold text-ink">По врачам (месяц)</h2>
          <div className="space-y-2">
            {stats.perDoctor.map((p) => (
              <div key={p.doctorId} className="flex items-center justify-between text-sm">
                <span className="text-muted truncate mr-2">{p.doctorName}</span>
                <span className="font-semibold text-ink shrink-0 tabular-nums">{p.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Appointments ── */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        {/* Table header bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-ink flex-1">Записи</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <input className="input w-full sm:w-40 text-sm" type="date" value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)} />
            <select className="input w-full sm:w-44 text-sm" value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">Все статусы</option>
              <option value="active">Активные</option>
              <option value="cancelled">Отменённые</option>
              <option value="completed">Завершённые</option>
            </select>
            {(filterDate || filterStatus) && (
              <button className="btn-ghost text-sm shrink-0" onClick={() => { setFilterDate(''); setFilterStatus(''); }}>
                Сбросить
              </button>
            )}
          </div>
        </div>

        {aLoading ? (
          <div className="py-10"><FullSpinner /></div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-gray-100">
              {appts?.map((a) => (
                <div key={a.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{a.clientName}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{a.clientPhone}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="text-xs text-gray-500">{a.doctor?.fullName}</p>
                  {a.service && (
                    <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                      {a.service.nameRu}
                    </span>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-gray-400 tabular-nums">{humanDate(a.slotDate)} · {a.slotTime}</span>
                    <span className="text-xs text-gray-400 tabular-nums">Записался: {humanDateTime(a.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <a href={`tel:${a.clientPhone}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs text-gray-600 hover:border-primary hover:text-primary transition-colors">
                      <IconPhone /><span>Звонок</span>
                    </a>
                    <a href={waLink(a.clientPhone)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs text-gray-600 hover:border-[#25D366] hover:text-[#25D366] transition-colors">
                      <IconWhatsApp /><span>WA</span>
                    </a>
                    <button onClick={() => openSms(a.clientPhone, a.clientName, `${a.slotTime} · ${a.doctor?.fullName}`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs text-gray-600 hover:border-primary hover:text-primary transition-colors">
                      <IconSms /><span>SMS</span>
                    </button>
                    {a.status === 'active' && (
                      <>
                        <button onClick={() => completeMut.mutate(a.id)}
                          className="text-xs text-green-600 hover:underline py-1 px-1">
                          Завершить
                        </button>
                        <button onClick={() => cancelMut.mutate(a.id)}
                          className="ml-auto text-xs text-red-500 hover:underline py-1 px-1">
                          Отменить
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {!appts?.length && (
                <p className="py-10 text-center text-gray-400 text-sm">Записей нет</p>
              )}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">Время</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Пациент</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Врач</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Услуга</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Статус</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Записался</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Действия</th>
                    <th className="py-3 px-4 w-24"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {appts?.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-primary tabular-nums">{a.slotTime}</p>
                        <p className="text-xs text-gray-400 mt-0.5 tabular-nums">{humanDate(a.slotDate)}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-gray-900">{a.clientName}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{a.clientPhone}</p>
                      </td>
                      <td className="py-3.5 px-4 text-gray-700">{a.doctor?.fullName}</td>
                      <td className="py-3.5 px-4">
                        {a.service ? (
                          <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                            {a.service.nameRu}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4"><StatusBadge status={a.status} /></td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs text-gray-500 tabular-nums whitespace-nowrap">{humanDateTime(a.createdAt)}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1">
                          <a href={`tel:${a.clientPhone}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors">
                            <IconPhone /><span>Звонок</span>
                          </a>
                          <a href={waLink(a.clientPhone)} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:border-[#25D366] hover:text-[#25D366] hover:bg-green-50 transition-colors">
                            <IconWhatsApp /><span>WA</span>
                          </a>
                          <button onClick={() => openSms(a.clientPhone, a.clientName, `${a.slotTime} · ${a.doctor?.fullName}`)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors">
                            <IconSms /><span>SMS</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {a.status === 'active' && (
                          <>
                            <button onClick={() => completeMut.mutate(a.id)}
                              className="rounded-lg border border-green-200 px-2.5 py-1.5 text-xs text-green-600 hover:bg-green-50 transition-colors mr-1">
                              Завершить
                            </button>
                            <button onClick={() => cancelMut.mutate(a.id)}
                              className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-500 hover:bg-red-50 transition-colors">
                              Отменить
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!appts?.length && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400 text-sm">
                        Записей нет
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <SmsModal
        open={smsOpen}
        onClose={() => setSmsOpen(false)}
        defaultPhone={smsPhone}
        patientName={smsPatient || undefined}
        appointmentInfo={smsInfo || undefined}
      />
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number | string; color: 'primary' | 'blue' | 'indigo' | 'rose' }) {
  const colorMap = {
    primary: 'text-primary',
    blue:    'text-blue-600',
    indigo:  'text-indigo-600',
    rose:    'text-rose-500',
  };
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-4 py-4 shadow-sm">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl sm:text-3xl font-bold tabular-nums ${colorMap[color]}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string }> = {
    active:    { cls: 'bg-green-50 text-green-700',  label: 'Активна'    },
    cancelled: { cls: 'bg-red-50 text-red-600',      label: 'Отменена'   },
    completed: { cls: 'bg-gray-100 text-gray-500',   label: 'Завершена'  },
  };
  const { cls, label } = map[status] ?? map.completed;
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{label}</span>;
}
