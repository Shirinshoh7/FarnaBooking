import { useQuery } from '@tanstack/react-query';
import { api, assetUrl } from '../../lib/api';
import { useT, localized } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import type { PublicDoctor } from '../../lib/types';

function AvatarFallback() {
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary ring-2 ring-primary/20">
      <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    </div>
  );
}

function DoctorSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-4">
          <div className="skeleton h-14 w-14 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/5 rounded-lg" />
            <div className="skeleton h-3 w-1/3 rounded-lg" />
            <div className="skeleton h-3 w-1/4 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

const ChevronRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true">
    <path d="m9 18 6-6-6-6"/>
  </svg>
);

export function StepDoctor() {
  const { t, lang } = useT();
  const { symptom, problem, serviceFilter, setDoctor, setStep } = useBookingStore();
  const { data: doctors, isLoading } = useQuery<PublicDoctor[]>({
    queryKey: ['public-doctors'],
    queryFn: () => api.get('/doctors').then((r) => r.data),
  });

  const list = serviceFilter
    ? doctors?.filter((d) => d.services.some((s) => s.id === serviceFilter.id))
    : problem
      ? doctors?.filter((d) => problem.doctorIds.includes(d.id))
      : symptom
        ? doctors?.filter((d) => d.specialty.toLowerCase().includes(symptom.specialty.toLowerCase()))
        : doctors;

  function pick(d: PublicDoctor) {
    setDoctor(d);
    if (serviceFilter) {
      useBookingStore.getState().setService(serviceFilter.id);
      setStep('date');
    } else if (d.services.length === 1) {
      useBookingStore.getState().setService(d.services[0].id);
      setStep('date');
    } else {
      setStep('service');
    }
  }

  if (isLoading) return <DoctorSkeleton />;

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-ink text-base">{t.chooseDoctor}</h2>

      {serviceFilter && (
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary">
          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>
          {lang === 'ru' ? serviceFilter.nameRu : lang === 'tj' ? serviceFilter.nameTj : serviceFilter.nameEn}
        </div>
      )}
      {!serviceFilter && problem && (
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary">
          {lang === 'ru' ? problem.labelRu : lang === 'tj' ? problem.labelTj : problem.labelEn}
        </div>
      )}
      {!serviceFilter && !problem && symptom && (
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary">
          {t.recommendedDoctor}: {symptom.specialty}
        </div>
      )}

      <div className="scroll-list grid gap-2.5 max-h-[440px] overflow-y-auto pr-0.5">
        {list?.map((d) => (
          <button
            key={d.id}
            onClick={() => pick(d)}
            aria-label={`${t.chooseDoctor}: ${d.fullName}, ${d.specialty}`}
            className="group flex items-center gap-4 rounded-xl border-2 border-gray-100 bg-white p-4 text-left transition-all duration-200 hover:border-primary hover:bg-primary-light hover:shadow-md hover:shadow-primary/10 focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.99]"
          >
            {d.photoUrl ? (
              <img
                src={assetUrl(d.photoUrl)}
                alt={d.fullName}
                className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-gray-100 group-hover:ring-primary/30 transition-all"
              />
            ) : (
              <AvatarFallback />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-ink">{d.fullName}</p>
              <p className="mt-0.5 text-sm text-muted">{d.specialty}</p>
              {d.services.length > 0 && (
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary">
                  {d.services.length} {t.service.toLowerCase()}
                </span>
              )}
            </div>
            <ChevronRight />
          </button>
        ))}
        {!list?.length && (
          <div className="rounded-xl bg-gray-50 px-4 py-8 text-center">
            <p className="text-sm text-muted">{t.noSlots}</p>
          </div>
        )}
      </div>
    </div>
  );
}
