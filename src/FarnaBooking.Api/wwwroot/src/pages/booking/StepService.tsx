import { useT, localized } from '../../i18n';
import { useBookingStore } from '../../store/booking';

const IconClock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
  </svg>
);

const ChevronRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true">
    <path d="m9 18 6-6-6-6"/>
  </svg>
);

export function StepService() {
  const { t, lang } = useT();
  const { doctor, setService, setStep } = useBookingStore();

  function pick(id: number) { setService(id); setStep('date'); }

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-ink text-base">{t.chooseService}</h2>
      {doctor && (
        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2">
          <svg className="h-4 w-4 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          <span className="text-sm text-muted">{doctor.fullName}</span>
        </div>
      )}
      <div className="scroll-list grid gap-2 max-h-[440px] overflow-y-auto pr-0.5">
        {doctor?.services.map((s) => (
          <button
            key={s.id}
            onClick={() => pick(s.id)}
            className="group flex items-center justify-between rounded-xl border-2 border-gray-100 bg-white p-4 text-left transition-all duration-200 hover:border-primary hover:bg-primary-light hover:shadow-md hover:shadow-primary/10 focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.99]"
          >
            <span className="font-medium text-ink">{localized(s, 'name', lang)}</span>
            <div className="flex items-center gap-3 shrink-0 ml-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-muted group-hover:bg-white transition-colors">
                <IconClock />
                {s.durationMinutes} мин
              </span>
              <ChevronRight />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
