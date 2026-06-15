import { useState } from 'react';
import { monthMatrix, ymd } from '../lib/date';
import { useT } from '../i18n';

interface CalendarProps {
  value: string | null;
  onSelect: (date: string) => void;
  isDisabled?: (date: Date) => boolean;
}
function dushanbeTodayLocal(): Date {
  const s = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dushanbe' });
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function Calendar({ value, onSelect, isDisabled }: CalendarProps) {
  const { t } = useT();
  const today = dushanbeTodayLocal();
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const weeks = monthMatrix(view.year, view.month);

  const defaultDisabled = (d: Date) => {
    const t0 = dushanbeTodayLocal();
    return d < t0 || d.getDay() === 0;
  };
  const disabled = isDisabled ?? defaultDisabled;

  const prev = () => setView((v) => v.month === 0 ? { year: v.year-1, month: 11 } : { ...v, month: v.month-1 });
  const next = () => setView((v) => v.month === 11 ? { year: v.year+1, month: 0 } : { ...v, month: v.month+1 });
  const wdOrder = [1,2,3,4,5,6,0];

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={prev} className="rounded-card px-2 py-1 text-muted hover:bg-primary-light">‹</button>
        <span className="font-semibold text-ink">{t.months[view.month]} {view.year}</span>
        <button onClick={next} className="rounded-card px-2 py-1 text-muted hover:bg-primary-light">›</button>
      </div>
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {wdOrder.map((wd) => <div key={wd}>{t.weekdaysShort[wd]}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {weeks.flat().map((d, i) => {
          if (!d) return <div key={i} />;
          const ds = ymd(d);
          const isDis = disabled(d);
          const selected = value === ds;
          return (
            <button key={i} disabled={isDis} onClick={() => onSelect(ds)}
              className={`aspect-square rounded-card text-sm transition ${selected ? 'bg-primary font-semibold text-white' : isDis ? 'cursor-not-allowed text-border' : 'text-ink hover:bg-primary-light'}`}>
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
