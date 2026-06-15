import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { formatPhone, canonicalPhone, isValidPhone } from '../../lib/phone';
import { Spinner } from '../../components/ui/Spinner';
import type { Appointment, PublicDoctor } from '../../lib/types';
import { todayYmd, humanDateTime } from '../../lib/date';
import { useAuthStore } from '../../store/auth';
import { useNavigate } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { SmsModal } from '../../components/ui/SmsModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { RescheduleModal } from '../../components/ui/RescheduleModal';
import { RowMenu } from '../../components/ui/RowMenu';

const IconChevronL = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
);
const IconChevronR = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
);
const IconPlus = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
);
const IconLogout = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
);
const IconClock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-10 w-10 text-gray-300" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
);
const IconSms = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
);
const IconPhone = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.58 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
);
const IconWhatsApp = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
);

function ymd(d: Date) { return format(d, 'yyyy-MM-dd'); }

function waLink(phone: string) {
  return `https://wa.me/${phone.replace(/[^\d]/g, '')}`;
}

export default function ConsultantDashboard() {
  const qc = useQueryClient();
  const { show } = useToast();
  const { logout } = useAuthStore();
  const navigate = useNavigate();
  const today = todayYmd();

  const [filterDate, setFilterDate] = useState(today);
  const [bookOpen, setBookOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [smsOpen, setSmsOpen] = useState(false);
  const [smsPhone, setSmsPhone] = useState('');
  const [smsPatient, setSmsPatient] = useState('');
  const [smsInfo, setSmsInfo] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [bForm, setBForm] = useState({ doctorId: '', date: today, time: '', name: '', phone: '+992 ' });
  const [bErrors, setBErrors] = useState<Record<string, string>>({});

  const { data: appts, isLoading } = useQuery<Appointment[]>({
    queryKey: ['consultant-appts', filterDate],
    queryFn: () => api.get('/appointments', { params: { date: filterDate, status: 'active' } }).then((r) => r.data),
    refetchInterval: 30_000,
  });
  const { data: doctors } = useQuery<PublicDoctor[]>({
    queryKey: ['public-doctors'],
    queryFn: () => api.get('/doctors').then((r) => r.data),
  });
  const { data: slots } = useQuery<{ slots: string[] }>({
    queryKey: ['slots', bForm.doctorId, bForm.date],
    queryFn: () => api.get(`/doctors/${bForm.doctorId}/slots`, { params: { date: bForm.date } }).then((r) => r.data),
    enabled: !!bForm.doctorId && !!bForm.date,
  });

  const cancel = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => api.patch(`/appointments/${id}`, { action: 'cancel', reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['consultant-appts'] }); show('Запись отменена', 'success'); },
    onError: () => show('Ошибка при отмене', 'error'),
  });

  const completeMut = useMutation({
    mutationFn: (id: number) => api.patch(`/appointments/${id}`, { action: 'complete' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['consultant-appts'] }); show('Запись завершена', 'success'); },
    onError: () => show('Ошибка при завершении', 'error'),
  });
  const book = useMutation({
    mutationFn: () => api.post('/appointments/manual', {
      doctorId: Number(bForm.doctorId), slotDate: bForm.date, slotTime: bForm.time,
      clientName: bForm.name.trim(), clientPhone: canonicalPhone(bForm.phone), createdBy: 'consultant',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['consultant-appts'] });
      setBookOpen(false);
      setBForm({ doctorId: '', date: today, time: '', name: '', phone: '+992 ' });
      show('Запись создана', 'success');
    },
    onError: (e: any) => {
      const msg = e?.response?.status === 409 ? 'Слот уже занят' : (e?.response?.data?.error ?? 'Ошибка');
      show(msg, 'error');
    },
  });

  function submitBook() {
    const errs: Record<string, string> = {};
    if (!bForm.doctorId)            errs.doctor = 'Выберите врача';
    if (!bForm.time)                errs.time   = 'Выберите время';
    if (!bForm.name.trim())         errs.name   = 'Введите имя';
    if (!isValidPhone(bForm.phone)) errs.phone  = 'Формат: +992 XXX XXX XXX';
    if (Object.keys(errs).length) { setBErrors(errs); return; }
    setBErrors({});
    book.mutate();
  }

  function openSms(phone: string, name: string, info: string) {
    setSmsPhone(phone); setSmsPatient(name); setSmsInfo(info); setSmsOpen(true);
  }

  function shiftDate(days: number) {
    setFilterDate(ymd(addDays(new Date(filterDate), days)));
  }

  const isToday = filterDate === today;
  const dateLabel = isToday
    ? 'Сегодня'
    : format(new Date(filterDate), 'EEEE', { locale: ru });
  const fullDate = format(new Date(filterDate), 'd MMMM yyyy', { locale: ru });

  const sorted = [...(appts ?? [])].sort((a, b) => a.slotTime.localeCompare(b.slotTime));

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── Header ── */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="Farna Euroclinic" className="h-7 w-auto" />
            <div className="hidden sm:block h-5 w-px bg-gray-200" />
            <span className="hidden sm:block text-sm text-gray-500">Кабинет консультанта</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors"
              onClick={() => openSms('', '', '')}>
              <IconSms />
              <span>SMS</span>
            </button>
            <button
              className="btn-primary flex items-center gap-1.5 text-sm py-2 px-3 sm:px-4"
              onClick={() => { setBForm({ doctorId: '', date: today, time: '', name: '', phone: '+992 ' }); setBErrors({}); setBookOpen(true); }}>
              <IconPlus />
              <span className="hidden sm:inline">Создать запись</span>
              <span className="sm:hidden">Запись</span>
            </button>
            <button
              onClick={() => setLogoutOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500 hover:text-red-500 hover:border-red-200 transition-colors">
              <IconLogout />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 sm:px-6 py-5 space-y-4">

        {/* ── Date bar ── */}
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
          <button onClick={() => shiftDate(-1)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors">
            <IconChevronL />
          </button>

          <div className="flex flex-1 items-center gap-2 min-w-0">
            <div className="min-w-0">
              <span className="font-semibold text-gray-900 capitalize">{dateLabel}</span>
            </div>
            {!isToday && (
              <button onClick={() => setFilterDate(today)}
                className="hidden sm:block shrink-0 text-xs bg-blue-50 text-primary px-2.5 py-1 rounded-full hover:bg-primary hover:text-white transition-colors font-medium">
                Сегодня
              </button>
            )}
            {!isLoading && (
              <span className="shrink-0 ml-auto sm:ml-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-white">
                {sorted.length} {sorted.length === 1 ? 'запись' : sorted.length < 5 ? 'записи' : 'записей'}
              </span>
            )}
          </div>

          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="input w-28 sm:w-36 text-sm py-1.5 shrink-0"
          />

          <button onClick={() => shiftDate(1)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors">
            <IconChevronR />
          </button>
        </div>

        {/* ── Content ── */}
        {isLoading ? <FullSpinner /> : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">Время</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Пациент</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Врач</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Услуга</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Записался</th>
                    <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Действия</th>
                    <th className="py-3 px-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-300">
                  {sorted.map((a) => {
                    const apptInfo = [a.slotTime, a.doctor?.fullName, a.service?.nameRu].filter(Boolean).join(' · ');
                    return (
                      <tr key={a.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="py-4 px-4">
                          <span className="text-xl font-bold text-primary tabular-nums">{a.slotTime}</span>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-semibold text-gray-900">{a.clientName}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{a.clientPhone}</p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-gray-800">{a.doctor?.fullName}</p>
                          {a.doctor?.specialty && (
                            <p className="text-xs text-gray-400 mt-0.5">{a.doctor.specialty}</p>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          {a.service ? (
                            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                              {a.service.nameRu}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-xs text-gray-500 tabular-nums whitespace-nowrap">{humanDateTime(a.createdAt)}</p>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1.5">
                            <a
                              href={`tel:${a.clientPhone}`}
                              aria-label={`Позвонить ${a.clientName}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors">
                              <IconPhone />
                              Позвонить
                            </a>
                            <a
                              href={waLink(a.clientPhone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp ${a.clientName}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-[#25D366] hover:text-[#25D366] hover:bg-green-50 transition-colors">
                              <IconWhatsApp />
                              WA
                            </a>
                            <button
                              onClick={() => openSms(a.clientPhone, a.clientName, apptInfo)}
                              aria-label={`SMS клиенту ${a.clientName}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors">
                              <IconSms />
                              SMS
                            </button>
                          </div>
                        </td>
                        <td className="py-4 px-3">
                          <RowMenu items={[
                            { label: 'Перенести', onClick: () => setRescheduleTarget(a) },
                            { label: 'Завершить', onClick: () => completeMut.mutate(a.id) },
                            { label: 'Отменить запись', onClick: () => { setCancelTarget(a); setCancelReason(''); }, variant: 'danger' },
                          ]} />
                        </td>
                      </tr>
                    );
                  })}
                  {sorted.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-20 text-center">
                        <div className="flex flex-col items-center gap-3 text-gray-400">
                          <IconClock />
                          <p className="text-sm">На {fullDate} записей нет</p>
                          <button
                            className="text-sm text-primary hover:underline font-medium"
                            onClick={() => { setBForm((f) => ({ ...f, date: filterDate })); setBookOpen(true); }}>
                            Создать запись на этот день
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-2">
              {sorted.map((a) => {
                const apptInfo = [a.slotTime, a.doctor?.fullName, a.service?.nameRu].filter(Boolean).join(' · ');
                return (
                  <div key={a.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl font-bold text-primary tabular-nums pt-0.5">{a.slotTime}</span>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900">{a.clientName}</p>
                          <p className="text-sm text-gray-500 mt-0.5">{a.doctor?.fullName}</p>
                          {a.service && (
                            <span className="inline-block mt-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                              {a.service.nameRu}
                            </span>
                          )}
                        </div>
                      </div>
                      <RowMenu items={[
                        { label: 'Перенести', onClick: () => setRescheduleTarget(a) },
                        { label: 'Завершить', onClick: () => completeMut.mutate(a.id) },
                        { label: 'Отменить запись', onClick: () => { setCancelTarget(a); setCancelReason(''); }, variant: 'danger' },
                      ]} />
                    </div>
                    <p className="mt-2 text-xs text-gray-400 tabular-nums">Записался: {humanDateTime(a.createdAt)}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-gray-100">
                      <a href={`tel:${a.clientPhone}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary transition-colors">
                        <IconPhone /><span>Позвонить</span>
                      </a>
                      <a href={waLink(a.clientPhone)} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-[#25D366] hover:text-[#25D366] transition-colors">
                        <IconWhatsApp /><span>WA</span>
                      </a>
                      <button onClick={() => openSms(a.clientPhone, a.clientName, apptInfo)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary transition-colors">
                        <IconSms /><span>SMS</span>
                      </button>
                    </div>
                  </div>
                );
              })}
              {sorted.length === 0 && (
                <div className="bg-white border border-gray-200 rounded-xl py-14 flex flex-col items-center text-center gap-3">
                  <IconClock />
                  <p className="text-sm text-gray-400">На {fullDate} записей нет</p>
                  <button
                    className="text-sm text-primary hover:underline font-medium"
                    onClick={() => { setBForm((f) => ({ ...f, date: filterDate })); setBookOpen(true); }}>
                    Создать запись на этот день
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* ── Modals ── */}
      <SmsModal
        open={smsOpen}
        onClose={() => setSmsOpen(false)}
        defaultPhone={smsPhone}
        patientName={smsPatient || undefined}
        appointmentInfo={smsInfo || undefined}
      />

      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title="Создать запись"
        footer={<>
          <button className="btn-ghost" onClick={() => setBookOpen(false)}>Отмена</button>
          <button className="btn-primary" onClick={submitBook} disabled={book.isPending}>
            {book.isPending ? <Spinner /> : 'Записать'}
          </button>
        </>}>
        <div className="space-y-3">
          <div>
            <label className="label">Врач *</label>
            <select className={`input ${bErrors.doctor ? 'input-error' : ''}`}
              value={bForm.doctorId}
              onChange={(e) => { setBForm({ ...bForm, doctorId: e.target.value, time: '' }); setBErrors((p) => ({ ...p, doctor: '' })); }}>
              <option value="">Выберите врача…</option>
              {doctors?.map((d) => <option key={d.id} value={d.id}>{d.fullName} — {d.specialty}</option>)}
            </select>
            {bErrors.doctor && <p className="field-error">{bErrors.doctor}</p>}
          </div>
          <div>
            <label className="label">Дата *</label>
            <input className="input" type="date" value={bForm.date}
              onChange={(e) => setBForm({ ...bForm, date: e.target.value, time: '' })} />
          </div>
          <div>
            <label className="label">Время *</label>
            {!bForm.doctorId ? (
              <p className="text-sm text-muted">Сначала выберите врача</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {slots?.slots.map((s) => (
                  <button key={s} type="button"
                    onClick={() => { setBForm({ ...bForm, time: s }); setBErrors((p) => ({ ...p, time: '' })); }}
                    className={`rounded-card border px-3 py-1.5 text-sm font-medium transition ${
                      bForm.time === s
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-white hover:border-primary hover:bg-primary-light'
                    }`}>
                    {s}
                  </button>
                ))}
                {slots && !slots.slots.length && <p className="text-sm text-muted">Нет свободных слотов на эту дату</p>}
                {!slots && bForm.doctorId && <p className="text-sm text-muted">Загрузка…</p>}
              </div>
            )}
            {bErrors.time && <p className="field-error">{bErrors.time}</p>}
          </div>
          <div className="border-t border-border pt-3 space-y-3">
            <div>
              <label className="label">Имя клиента *</label>
              <input className={`input ${bErrors.name ? 'input-error' : ''}`}
                type="text" autoComplete="off" placeholder="Фамилия Имя"
                value={bForm.name}
                onChange={(e) => { setBForm({ ...bForm, name: e.target.value }); setBErrors((p) => ({ ...p, name: '' })); }} />
              {bErrors.name && <p className="field-error">{bErrors.name}</p>}
            </div>
            <div>
              <label className="label">Телефон *</label>
              <input className={`input ${bErrors.phone ? 'input-error' : ''}`}
                type="tel" inputMode="tel" autoComplete="off"
                value={bForm.phone}
                onChange={(e) => { setBForm({ ...bForm, phone: formatPhone(e.target.value) }); setBErrors((p) => ({ ...p, phone: '' })); }} />
              {bErrors.phone && <p className="field-error">{bErrors.phone}</p>}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => { logout(); navigate('/admin'); }}
        title="Выйти из системы"
        message="Вы уверены, что хотите выйти?"
        confirmLabel="Выйти"
        variant="danger"
      />

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => { cancel.mutate({ id: cancelTarget!.id, reason: cancelReason }); setCancelTarget(null); }}
        title="Отменить запись"
        message={`Клиент: ${cancelTarget?.clientName}`}
        confirmLabel="Отменить запись"
        variant="danger"
        loading={cancel.isPending}>
        <div>
          <label className="label">Причина отмены</label>
          <textarea
            className="input resize-none h-20"
            placeholder="Например: перенос на другое время, клиент отказался..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>

      <RescheduleModal
        open={!!rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        appointment={rescheduleTarget}
      />
    </div>
  );
}
