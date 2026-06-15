import React from 'react';
import { useT, localized } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import { humanDate } from '../../lib/date';

function SuccessIcon() {
  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping" style={{ animationDuration: '2s' }} />
      <div className="absolute inset-3 rounded-full bg-primary/15" />
      <div className="animate-success-pop relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary to-teal-400 shadow-xl shadow-primary/35">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-8 w-8 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
    </div>
  );
}

export function StepSuccess() {
  const { t, lang } = useT();
  const { doctor, date, time, name, serviceId, reset } = useBookingStore();
  const service = doctor?.services.find((s) => s.id === serviceId);

  return (
    <div className="space-y-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <SuccessIcon />
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-ink">{t.successTitle}</h2>
          <p className="text-sm text-muted">{t.smsWillBeSent}</p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-left space-y-3">
        <Row icon="doctor" label={t.doctor} value={doctor?.fullName ?? ''} />
        {service && <Row icon="service" label={t.service} value={localized(service, 'name', lang)} />}
        {date && <Row icon="date" label={t.date} value={humanDate(date)} />}
        {time && <Row icon="time" label={t.time} value={time} />}
        <Row icon="person" label={t.name} value={name} />
      </div>

      <button
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-primary bg-white py-3.5 font-semibold text-primary transition-all duration-200 hover:bg-primary-light active:scale-[0.98]"
        onClick={reset}
      >
        {t.bookAgain}
      </button>
    </div>
  );
}

const ICONS: Record<string, React.ReactNode> = {
  doctor: (
    <svg className="h-4 w-4 text-primary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  service: (
    <svg className="h-4 w-4 text-primary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/>
    </svg>
  ),
  date: (
    <svg className="h-4 w-4 text-primary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  time: (
    <svg className="h-4 w-4 text-primary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
    </svg>
  ),
  person: (
    <svg className="h-4 w-4 text-primary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
};

function Row({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      {ICONS[icon]}
      <span className="text-muted shrink-0">{label}</span>
      <span className="ml-auto font-semibold text-ink text-right">{value}</span>
    </div>
  );
}
