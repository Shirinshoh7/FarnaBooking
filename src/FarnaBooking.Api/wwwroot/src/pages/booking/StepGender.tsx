import { useT } from '../../i18n';
import { useBookingStore } from '../../store/booking';

function MaleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <circle cx="10" cy="14" r="5.5" stroke="currentColor" strokeWidth="1.75"/>
      <path d="M14.2 9.8 19 5M19 5h-4M19 5v4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function FemaleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <circle cx="12" cy="9.5" r="5.5" stroke="currentColor" strokeWidth="1.75"/>
      <path d="M12 15v5M9.5 18h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
    </svg>
  );
}

export function StepGender() {
  const { t } = useT();
  const { setGender } = useBookingStore();

  return (
    <div className="space-y-5">
      <div className="text-center space-y-1">
        <h2 className="text-base font-bold text-ink">{t.gender}</h2>
        <p className="text-xs text-muted">{t.genderHint}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Male */}
        <button
          type="button"
          onClick={() => setGender('male')}
          className="group relative flex items-center gap-3 rounded-xl border-2 border-gray-100 bg-white px-4 py-4 text-left transition-all duration-200 hover:border-blue-400 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-400 active:scale-[0.98]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-500 transition-colors group-hover:bg-blue-100">
            <MaleIcon />
          </span>
          <span className="font-semibold text-sm text-ink group-hover:text-blue-700 transition-colors">
            {t.genderMale}
          </span>
        </button>

        {/* Female */}
        <button
          type="button"
          onClick={() => setGender('female')}
          className="group relative flex items-center gap-3 rounded-xl border-2 border-gray-100 bg-white px-4 py-4 text-left transition-all duration-200 hover:border-pink-400 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-400 active:scale-[0.98]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pink-50 text-pink-500 transition-colors group-hover:bg-pink-100">
            <FemaleIcon />
          </span>
          <span className="font-semibold text-sm text-ink group-hover:text-pink-700 transition-colors">
            {t.genderFemale}
          </span>
        </button>
      </div>
    </div>
  );
}
