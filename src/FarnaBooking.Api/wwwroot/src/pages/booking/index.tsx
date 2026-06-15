import { useBookingStore } from '../../store/booking';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { StepGender }        from './StepGender';
import { StepFlow }          from './StepFlow';
import { StepCategory }      from './StepCategory';
import { StepSymptom }       from './StepSymptom';
import { StepServiceFilter } from './StepServiceFilter';
import { StepDoctor }        from './StepDoctor';
import { StepService }       from './StepService';
import { StepDate }          from './StepDate';
import { StepTime }          from './StepTime';
import { StepContact }       from './StepContact';
import { StepSuccess }       from './StepSuccess';

type BookingStep =
  | 'choose' | 'gender' | 'a_doctor' | 'b_category' | 'b_symptom'
  | 'c_category' | 'c_service' | 'service' | 'date' | 'time' | 'contact' | 'success';

const STEP_INDEX: Record<BookingStep, number> = {
  choose: 0, gender: 1, a_doctor: 1, b_category: 2, b_symptom: 3,
  c_category: 2, c_service: 3, service: 3, date: 4, time: 5, contact: 6, success: 7,
};
const TOTAL_STEPS = 6;
const NO_BACK: BookingStep[] = ['choose', 'success'];

function ProgressBar({ step }: { step: BookingStep }) {
  const current = STEP_INDEX[step];
  if (step === 'choose' || current === 7) return null;
  return (
    <div className="flex flex-1 items-center gap-2">
      <div className="flex flex-1 gap-1" role="progressbar" aria-valuenow={current} aria-valuemin={1} aria-valuemax={TOTAL_STEPS}>
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
              i < current ? 'bg-gradient-to-r from-primary to-teal-400' : 'bg-gray-100'
            }`}
          />
        ))}
      </div>
      <span className="shrink-0 text-[11px] font-medium text-muted tabular-nums">{current}/{TOTAL_STEPS}</span>
    </div>
  );
}

const BackArrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
    <path d="m15 18-6-6 6-6" />
  </svg>
);

export default function BookingPage() {
  const { step, goBack } = useBookingStore();
  const showBack = !NO_BACK.includes(step as BookingStep);

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/70 via-white to-white flex flex-col items-center px-4 py-6">

      {/* Decorative background blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute -top-28 -right-28 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute top-1/2 -left-20 h-48 w-48 rounded-full bg-teal-300/15 blur-2xl" />
        <div className="absolute bottom-20 right-10 h-32 w-32 rounded-full bg-cyan-200/20 blur-2xl" />
      </div>

      <div className="relative w-full max-w-md">

        {/* Top bar */}
        <div className="mb-5 flex items-center justify-between">
          <img src="/logo.svg" alt="Farna Euroclinic" className="h-8 w-auto" />
          <LanguageSwitcher />
        </div>

        {/* Main card */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_4px_32px_rgba(0,165,150,0.14)]">

          {/* Gradient accent bar */}
          <div className="h-[3px] w-full bg-gradient-to-r from-primary via-teal-400 to-cyan-400" />

          <div className="p-5 sm:p-6">

            {/* Navigation row — hidden on choose screen where it would be empty */}
            <div className={`flex items-center gap-3 min-h-[36px] ${step === 'choose' ? 'hidden' : 'mb-5'}`}>
              <div className="w-9 shrink-0">
                {showBack && (
                  <button
                    onClick={goBack}
                    aria-label="Назад"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-300 bg-white text-gray-600 shadow-sm transition-all duration-200 hover:border-primary hover:bg-primary hover:text-white hover:shadow-md active:scale-95"
                  >
                    <BackArrow />
                  </button>
                )}
              </div>
              <ProgressBar step={step as BookingStep} />
              <div className="w-9 shrink-0" />
            </div>

            {step === 'choose'     && <StepFlow />}
            {step === 'gender'     && <StepGender />}
            {step === 'b_category' && <StepCategory />}
            {step === 'b_symptom'  && <StepSymptom />}
            {step === 'c_category' && <StepCategory />}
            {step === 'c_service'  && <StepServiceFilter />}
            {step === 'a_doctor'  && <StepDoctor />}
            {step === 'service'   && <StepService />}
            {step === 'date'      && <StepDate />}
            {step === 'time'      && <StepTime />}
            {step === 'contact'   && <StepContact />}
            {step === 'success'   && <StepSuccess />}
          </div>
        </div>

      </div>
    </div>
  );
}
