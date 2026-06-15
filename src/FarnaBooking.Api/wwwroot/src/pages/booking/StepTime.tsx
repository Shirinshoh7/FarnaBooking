import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useT } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import { FullSpinner } from '../../components/ui/Spinner';
import { humanDate } from '../../lib/date';

export function StepTime() {
  const { t } = useT();
  const { doctor, date, time, setTime, setStep } = useBookingStore();

  const { data, isLoading } = useQuery<{ slots: string[] }>({
    queryKey: ['slots', doctor?.id, date],
    queryFn: () => api.get(`/doctors/${doctor!.id}/slots`, { params: { date } }).then((r) => r.data),
    enabled: !!doctor && !!date,
  });

  if (isLoading) return <FullSpinner label={t.loading} />;

  const slots = data?.slots ?? [];
  const morning = slots.filter((s) => parseInt(s) < 12);
  const afternoon = slots.filter((s) => parseInt(s) >= 12 && parseInt(s) < 17);
  const evening = slots.filter((s) => parseInt(s) >= 17);

  const groups = [
    { label: 'Утро', icon: '🌅', items: morning },
    { label: 'День', icon: '☀️', items: afternoon },
    { label: 'Вечер', icon: '🌆', items: evening },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-ink text-base">{t.chooseTime}</h2>
      {date && (
        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2">
          <svg className="h-4 w-4 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span className="text-sm text-muted">{humanDate(date)}</span>
        </div>
      )}

      {!slots.length ? (
        <div className="rounded-xl bg-gray-50 px-4 py-8 text-center">
          <p className="text-sm text-muted">{t.noSlots}</p>
        </div>
      ) : groups.length > 0 ? (
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {g.label}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {g.items.map((s) => (
                  <button
                    key={s}
                    onClick={() => { setTime(s); setStep('contact'); }}
                    className={`rounded-xl border-2 py-3 text-sm font-semibold transition-all duration-200 active:scale-95 ${
                      time === s
                        ? 'border-primary bg-gradient-to-br from-primary to-teal-400 text-white shadow-md shadow-primary/30'
                        : 'border-gray-100 bg-white text-ink hover:border-primary hover:bg-primary-light hover:shadow-sm'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {slots.map((s) => (
            <button
              key={s}
              onClick={() => { setTime(s); setStep('contact'); }}
              className={`rounded-xl border-2 py-3 text-sm font-semibold transition-all duration-200 active:scale-95 ${
                time === s
                  ? 'border-primary bg-gradient-to-br from-primary to-teal-400 text-white shadow-md shadow-primary/30'
                  : 'border-gray-100 bg-white text-ink hover:border-primary hover:bg-primary-light hover:shadow-sm'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
