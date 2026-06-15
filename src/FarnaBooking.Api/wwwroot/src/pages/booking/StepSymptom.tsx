import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useT, localized } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import { FullSpinner } from '../../components/ui/Spinner';
import type { Problem } from '../../lib/types';

const ChevronRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true">
    <path d="m9 18 6-6-6-6"/>
  </svg>
);

function doctorLabel(n: number, t: { doctorOne: string; doctorFew: string; doctorMany: string }) {
  const form = n === 1 ? t.doctorOne : (n >= 2 && n <= 4) ? t.doctorFew : t.doctorMany;
  return `${n} ${form}`;
}

export function StepSymptom() {
  const { t, lang } = useT();
  const { setProblem, setStep, gender, category } = useBookingStore();
  const { data: problems, isLoading } = useQuery<Problem[]>({
    queryKey: ['problems-public', category?.id ?? null],
    queryFn: () => api.get('/problems', { params: category ? { categoryId: category.id } : {} }).then((r) => r.data),
  });

  if (isLoading) return <FullSpinner label={t.loading} />;

  function pick(p: Problem) {
    setProblem(p);
    setStep('a_doctor');
  }

  const filtered = problems?.filter(
    (p) => !p.targetGender || p.targetGender === gender
  );

  const categoryName = category
    ? (lang === 'ru' ? category.nameRu : lang === 'tj' ? category.nameTj : category.nameEn)
    : null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-bold text-ink text-base">{t.chooseSymptom}</h2>
        {categoryName && (
          <p className="mt-0.5 text-xs text-muted">{categoryName}</p>
        )}
      </div>

      {!filtered?.length && (
        <div className="rounded-xl bg-gray-50 px-4 py-8 text-center">
          <p className="text-sm text-muted">{t.noProblemsFound}</p>
        </div>
      )}

      <div className="scroll-list grid gap-2 max-h-[440px] overflow-y-auto pr-0.5">
        {filtered?.map((p) => (
          <button
            key={p.id}
            onClick={() => pick(p)}
            className="group flex items-center justify-between rounded-xl border-2 border-gray-100 bg-white p-4 text-left transition-all duration-200 hover:border-primary hover:bg-primary-light hover:shadow-md hover:shadow-primary/10 focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.99]"
          >
            <span className="font-medium text-ink">
              {lang === 'ru' ? p.labelRu : lang === 'tj' ? p.labelTj : p.labelEn}
            </span>
            <div className="flex items-center gap-3 shrink-0 ml-3">
              <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary group-hover:bg-white transition-colors">
                {doctorLabel(p.doctorIds.length, t)}
              </span>
              <ChevronRight />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
