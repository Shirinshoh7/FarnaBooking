import { useT } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import { Calendar } from '../../components/Calendar';

export function StepDate() {
  const { t } = useT();
  const { date, setDate, setStep, doctor } = useBookingStore();

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-ink text-base">{t.chooseDate}</h2>
      {doctor && (
        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2">
          <svg className="h-4 w-4 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          <span className="text-sm text-muted">{doctor.fullName}</span>
        </div>
      )}
      <Calendar value={date} onSelect={(d) => { setDate(d); setStep('time'); }} />
    </div>
  );
}
