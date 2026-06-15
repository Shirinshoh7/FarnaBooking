import { useT } from '../../i18n';
import { useBookingStore } from '../../store/booking';

const IconDoctor = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-primary" aria-hidden="true">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
    <path d="M12 11v4M10 13h4"/>
  </svg>
);

const IconService = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-primary" aria-hidden="true">
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
    <rect x="9" y="3" width="6" height="4" rx="1"/>
    <path d="M9 12h6M9 16h4"/>
  </svg>
);

const IconSymptom = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-primary" aria-hidden="true">
    <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
  </svg>
);

const ChevronRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true">
    <path d="m9 18 6-6-6-6"/>
  </svg>
);

export function StepFlow() {
  const { t } = useT();
  const { startFlow } = useBookingStore();

  const options = [
    {
      icon: <IconDoctor />,
      title: t.flowKnowDoctor,
      desc: t.flowKnowDoctorDesc,
      onClick: () => startFlow('a_doctor'),
    },
    {
      icon: <IconService />,
      title: t.flowService,
      desc: t.flowServiceDesc,
      onClick: () => startFlow('c_service'),
    },
    {
      icon: <IconSymptom />,
      title: t.flowSymptom,
      desc: t.flowSymptomDesc,
      onClick: () => startFlow('b_symptom'),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="text-xl font-bold text-ink">{t.flowChoose}</h1>
      </div>
      <div className="grid gap-3">
        {options.map((o) => (
          <button
            key={o.title}
            onClick={o.onClick}
            className="group flex items-center gap-4 rounded-xl border-2 border-gray-100 bg-white p-4 text-left transition-all duration-200 hover:border-primary hover:bg-primary-light hover:shadow-md hover:shadow-primary/10 focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.99]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light transition-colors group-hover:bg-white">
              {o.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{o.title}</p>
              <p className="mt-0.5 text-sm text-muted">{o.desc}</p>
            </div>
            <ChevronRight />
          </button>
        ))}
      </div>
    </div>
  );
}
