import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useT } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import { FullSpinner } from '../../components/ui/Spinner';
import type { ServiceCategory } from '../../lib/types';

const IconCategory = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-primary" aria-hidden="true">
    <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
  </svg>
);

const ChevronRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true">
    <path d="m9 18 6-6-6-6"/>
  </svg>
);

export function StepCategory() {
  const { t, lang } = useT();
  const { setCategory, step } = useBookingStore();

  const catType = step === 'c_category' ? 'service' : 'problem';

  const { data: categories, isLoading } = useQuery<ServiceCategory[]>({
    queryKey: ['categories-public', catType],
    queryFn: () => api.get(`/categories?type=${catType}`).then((r) => r.data),
  });

  if (isLoading) return <FullSpinner label={t.loading} />;

  const name = (c: ServiceCategory) =>
    lang === 'ru' ? c.nameRu : lang === 'tj' ? c.nameTj : c.nameEn;

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-ink text-base">{t.chooseCategory}</h2>

      {!categories?.length && (
        <div className="rounded-xl bg-gray-50 px-4 py-8 text-center">
          <p className="text-sm text-muted">{t.noCategoriesFound}</p>
        </div>
      )}

      <div className="scroll-list grid gap-2 max-h-[440px] overflow-y-auto pr-0.5">
        {categories?.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c)}
            className="group flex items-center justify-between rounded-xl border-2 border-gray-100 bg-white p-4 text-left transition-all duration-200 hover:border-primary hover:bg-primary-light hover:shadow-md hover:shadow-primary/10 focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light group-hover:bg-white transition-colors shrink-0">
                <IconCategory />
              </span>
              <span className="font-medium text-ink">{name(c)}</span>
            </div>
            <ChevronRight />
          </button>
        ))}
      </div>
    </div>
  );
}
