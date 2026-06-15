import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useT } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import { FullSpinner } from '../../components/ui/Spinner';
import type { ServiceLite } from '../../lib/types';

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

export function StepServiceFilter() {
  const { t, lang } = useT();
  const { setServiceFilter, setStep: goToDoctor, gender, category } = useBookingStore();

  const { data: services, isLoading } = useQuery<ServiceLite[]>({
    queryKey: ['public-services', category?.id ?? null],
    queryFn: () => api.get(category ? `/services?categoryId=${category.id}` : '/services').then((r) => r.data),
  });

  if (isLoading) return <FullSpinner label={t.loading} />;

  function pick(s: ServiceLite) {
    setServiceFilter(s);
    goToDoctor('a_doctor');
  }

  const name = (s: ServiceLite) =>
    lang === 'ru' ? s.nameRu : lang === 'tj' ? s.nameTj : s.nameEn;

  const catName = category
    ? (lang === 'ru' ? category.nameRu : lang === 'tj' ? category.nameTj : category.nameEn)
    : null;

  const filtered = services?.filter(
    (s) => !s.targetGender || s.targetGender === gender
  );

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-ink text-base">{t.chooseService}</h2>
      {catName && (
        <p className="text-sm text-muted -mt-2">{catName}</p>
      )}

      {!filtered?.length && (
        <div className="rounded-xl bg-gray-50 px-4 py-8 text-center">
          <p className="text-sm text-muted">{t.noServicesFound}</p>
        </div>
      )}

      <div className="scroll-list grid gap-2 max-h-[440px] overflow-y-auto pr-0.5">
        {filtered?.map((s) => (
          <button
            key={s.id}
            onClick={() => pick(s)}
            className="group flex items-center justify-between rounded-xl border-2 border-gray-100 bg-white p-4 text-left transition-all duration-200 hover:border-primary hover:bg-primary-light hover:shadow-md hover:shadow-primary/10 focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.99]"
          >
            <span className="font-medium text-ink">{name(s)}</span>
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
