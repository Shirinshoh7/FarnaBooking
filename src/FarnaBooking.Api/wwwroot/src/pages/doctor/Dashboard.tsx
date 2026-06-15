import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { todayYmd } from '../../lib/date';
import { useAuthStore } from '../../store/auth';
import { useNavigate } from 'react-router-dom';
import type { Appointment, Slot } from '../../lib/types';
import { addDays, format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { SmsModal } from '../../components/ui/SmsModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { RescheduleModal } from '../../components/ui/RescheduleModal';
import { RowMenu } from '../../components/ui/RowMenu';

const Ico = {
  ChevL:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>,
  ChevR:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>,
  Logout: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>,
  Lock:   () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  Unlock: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>,
  Sms:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  Phone:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.58 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  Wa:     () => <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>,
  Clock:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-10 w-10 text-gray-300" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
};

interface DayData { date: string; appointments: Appointment[]; slots: Slot[]; }
function ymd(d: Date) { return format(d, 'yyyy-MM-dd'); }
function waLink(p: string) { return `https://wa.me/${p.replace(/[^\d]/g, '')}`; }

export default function DoctorDashboard() {
  const qc = useQueryClient();
  const { show } = useToast();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const today = todayYmd();
  const [selectedDate, setSelectedDate] = useState(today);
  const [logoutOpen, setLogoutOpen]     = useState(false);
  const [smsOpen, setSmsOpen]           = useState(false);
  const [smsPhone, setSmsPhone]         = useState('');
  const [smsPatient, setSmsPatient]     = useState('');
  const [smsInfo, setSmsInfo]           = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);

  const { data, isLoading } = useQuery<DayData>({
    queryKey: ['doctor-day', selectedDate],
    queryFn: () => api.get('/my/appointments', { params: { date: selectedDate } }).then((r) => r.data),
    refetchInterval: 60_000,
  });

  const blockMut = useMutation({
    mutationFn: (t: string) => api.post('/my/blocked-slots', { slotDate: selectedDate, slotTime: t }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['doctor-day'] }); show('Слот заблокирован', 'success'); },
    onError: (e: any) => show(e?.response?.data?.error ?? 'Ошибка', 'error'),
  });
  const unblockMut = useMutation({
    mutationFn: (id: number) => api.delete(`/my/blocked-slots/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['doctor-day'] }); show('Слот разблокирован', 'success'); },
    onError: (e: any) => show(e?.response?.data?.error ?? 'Ошибка', 'error'),
  });

  function shiftDate(d: number) { setSelectedDate(ymd(addDays(new Date(selectedDate), d))); }
  function openSms(phone: string, name: string, info: string) {
    setSmsPhone(phone); setSmsPatient(name); setSmsInfo(info); setSmsOpen(true);
  }

  const isToday    = selectedDate === today;
  const dateLabel  = isToday ? 'Сегодня' : format(new Date(selectedDate), 'EEEE', { locale: ru });
  const fullDate   = format(new Date(selectedDate), 'd MMMM yyyy', { locale: ru });
  const bookedCount = (data?.slots ?? []).filter((s) => s.status === 'BOOKED').length;
  const freeCount   = (data?.slots ?? []).filter((s) => s.status === 'FREE').length;

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── Header ── */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-20">
        <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/logo.svg" alt="Farna Euroclinic" className="h-7 w-auto shrink-0" />
            <div className="hidden sm:block h-5 w-px bg-gray-200" />
            <div className="hidden sm:block min-w-0">
              <p className="text-sm font-semibold text-gray-900 leading-tight truncate">{user?.fullName || 'Врач'}</p>
              <p className="text-xs text-gray-400 leading-tight">Кабинет врача</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => openSms('', '', '')}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors">
              <Ico.Sms />
              <span className="hidden sm:inline text-xs">SMS</span>
            </button>
            <button onClick={() => setLogoutOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500 hover:text-red-500 hover:border-red-200 transition-colors">
              <Ico.Logout />
              <span className="hidden sm:inline text-xs">Выйти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 sm:px-6 py-5 space-y-4">

        {/* ── Date bar ── */}
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
          <button onClick={() => shiftDate(-1)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors">
            <Ico.ChevL />
          </button>

          <div className="flex flex-1 items-center gap-2 min-w-0">
            <div className="min-w-0">
              <span className="font-semibold text-gray-900 capitalize">{dateLabel}</span>
            </div>
            {!isToday && (
              <button onClick={() => setSelectedDate(today)}
                className="hidden sm:block shrink-0 text-xs bg-blue-50 text-primary px-2.5 py-1 rounded-full hover:bg-primary hover:text-white transition-colors font-medium">
                Сегодня
              </button>
            )}
            {!isLoading && data && (
              <div className="shrink-0 ml-auto sm:ml-0 flex items-center gap-1.5">
                {bookedCount > 0 && (
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-white">
                    {bookedCount} {bookedCount === 1 ? 'запись' : bookedCount < 5 ? 'записи' : 'записей'}
                  </span>
                )}
                {freeCount > 0 && (
                  <span className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-xs text-gray-500">
                    {freeCount} свободных
                  </span>
                )}
              </div>
            )}
          </div>

          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
            className="input w-28 sm:w-36 text-sm py-1.5 shrink-0" />

          <button onClick={() => shiftDate(1)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors">
            <Ico.ChevR />
          </button>
        </div>

        {/* ── Schedule table ── */}
        {isLoading ? <FullSpinner /> : !data?.slots.length ? (
          <div className="bg-white border border-gray-200 rounded-xl flex flex-col items-center py-20 text-center gap-3 shadow-sm">
            <Ico.Clock />
            <p className="font-medium text-gray-700">Нет рабочих слотов</p>
            <p className="text-sm text-gray-400">на {fullDate}</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">Время</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Пациент</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Услуга</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Статус</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Действия</th>
                    <th className="py-3 px-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-300">
                  {data.slots.map((slot) => {
                    const appt = data.appointments.find((a) => a.slotTime === slot.time);

                    /* BOOKED */
                    if (slot.status === 'BOOKED' && appt) return (
                      <tr key={slot.time} className="hover:bg-blue-50/30 transition-colors">
                        <td className="py-4 px-4">
                          <span className="text-xl font-bold text-primary tabular-nums">{slot.time}</span>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-semibold text-gray-900">{appt.clientName}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{appt.clientPhone}</p>
                        </td>
                        <td className="py-4 px-4">
                          {appt.service ? (
                            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                              {appt.service.nameRu}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-block rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                            Записан
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1.5">
                            <a href={`tel:${appt.clientPhone}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors">
                              <Ico.Phone />Позвонить
                            </a>
                            <a href={waLink(appt.clientPhone)} target="_blank" rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-[#25D366] hover:text-[#25D366] hover:bg-green-50 transition-colors">
                              <Ico.Wa />WA
                            </a>
                            <button
                              onClick={() => openSms(appt.clientPhone, appt.clientName, [slot.time, appt.service?.nameRu].filter(Boolean).join(' · '))}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors">
                              <Ico.Sms />SMS
                            </button>
                          </div>
                        </td>
                        <td className="py-4 px-3">
                          <RowMenu items={[{ label: 'Перенести', onClick: () => setRescheduleTarget(appt) }]} />
                        </td>
                      </tr>
                    );

                    /* FREE */
                    if (slot.status === 'FREE') return (
                      <tr key={slot.time} className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="text-base font-semibold text-gray-400 tabular-nums">{slot.time}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-sm text-gray-400">Свободно</span>
                        </td>
                        <td className="py-3.5 px-4" />
                        <td className="py-3.5 px-4">
                          <span className="inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-400">
                            Свободен
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <button onClick={() => blockMut.mutate(slot.time)} disabled={blockMut.isPending}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-500 hover:border-orange-300 hover:text-orange-600 hover:bg-orange-50 transition-colors">
                            <Ico.Lock />Заблокировать
                          </button>
                        </td>
                        <td className="py-3.5 px-3" />
                      </tr>
                    );

                    /* BLOCKED */
                    return (
                      <tr key={slot.time} className="opacity-50">
                        <td className="py-3.5 px-4">
                          <span className="text-base font-semibold text-gray-400 tabular-nums line-through">{slot.time}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-sm text-gray-400">Заблокировано</span>
                        </td>
                        <td className="py-3.5 px-4" />
                        <td className="py-3.5 px-4">
                          <span className="inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-400">
                            Заблокирован
                          </span>
                        </td>
                        <td className="py-3.5 px-4 opacity-100">
                          {slot.blockedId !== undefined && (
                            <button onClick={() => unblockMut.mutate(slot.blockedId!)} disabled={unblockMut.isPending}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-500 hover:border-green-300 hover:text-green-600 hover:bg-green-50 transition-colors opacity-100">
                              <Ico.Unlock />Разблокировать
                            </button>
                          )}
                        </td>
                        <td className="py-3.5 px-3" />
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-2">
              {data.slots.map((slot) => {
                const appt = data.appointments.find((a) => a.slotTime === slot.time);

                /* BOOKED */
                if (slot.status === 'BOOKED' && appt) return (
                  <div key={slot.time} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="h-1 bg-primary" />
                    <div className="p-4 flex gap-3 items-start">
                      <span className="text-2xl font-bold text-primary tabular-nums pt-0.5 shrink-0">{slot.time}</span>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <p className="font-semibold text-gray-900">{appt.clientName}</p>
                        {appt.service && (
                          <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                            {appt.service.nameRu}
                          </span>
                        )}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <a href={`tel:${appt.clientPhone}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-600 hover:border-primary hover:text-primary transition-colors">
                            <Ico.Phone /><span>Позвонить</span>
                          </a>
                          <a href={waLink(appt.clientPhone)} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-600 hover:border-[#25D366] hover:text-[#25D366] transition-colors">
                            <Ico.Wa /><span>WA</span>
                          </a>
                          <button onClick={() => openSms(appt.clientPhone, appt.clientName, [slot.time, appt.service?.nameRu].filter(Boolean).join(' · '))}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-600 hover:border-primary hover:text-primary transition-colors">
                            <Ico.Sms /><span>SMS</span>
                          </button>
                        </div>
                      </div>
                      <RowMenu items={[{ label: 'Перенести', onClick: () => setRescheduleTarget(appt) }]} />
                    </div>
                  </div>
                );

                /* FREE */
                if (slot.status === 'FREE') return (
                  <div key={slot.time} className="bg-white border border-gray-200 rounded-xl flex items-center gap-3 px-4 py-3">
                    <span className="w-14 shrink-0 font-semibold text-gray-400 tabular-nums">{slot.time}</span>
                    <span className="flex-1 text-sm text-gray-400">Свободно</span>
                    <button onClick={() => blockMut.mutate(slot.time)} disabled={blockMut.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-500 hover:border-orange-300 hover:text-orange-600 transition-colors">
                      <Ico.Lock />Заблокировать
                    </button>
                  </div>
                );

                /* BLOCKED */
                return (
                  <div key={slot.time} className="bg-white border border-gray-200 rounded-xl flex items-center gap-3 px-4 py-3 opacity-50">
                    <span className="w-14 shrink-0 font-semibold text-gray-400 tabular-nums line-through">{slot.time}</span>
                    <span className="flex-1 text-sm text-gray-400">Заблокировано</span>
                    {slot.blockedId !== undefined && (
                      <button onClick={() => unblockMut.mutate(slot.blockedId!)} disabled={unblockMut.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-500 hover:border-green-300 hover:text-green-600 transition-colors opacity-100">
                        <Ico.Unlock />Разблокировать
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>

      <SmsModal open={smsOpen} onClose={() => setSmsOpen(false)}
        defaultPhone={smsPhone} patientName={smsPatient || undefined} appointmentInfo={smsInfo || undefined} />

      <ConfirmDialog open={logoutOpen} onClose={() => setLogoutOpen(false)}
        onConfirm={() => { logout(); navigate('/admin'); }}
        title="Выйти из системы" message="Вы уверены, что хотите выйти?"
        confirmLabel="Выйти" variant="danger" />

      <RescheduleModal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} appointment={rescheduleTarget} />
    </div>
  );
}
