import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

export const ymd = (d: Date) => format(d, 'yyyy-MM-dd');
export const todayYmd = (): string =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dushanbe' });
export function humanDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}
export function humanDateTime(isoString: string): string {
  const d = new Date(isoString);
  const fmt = new Intl.DateTimeFormat('ru', {
    timeZone: 'Asia/Dushanbe',
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
  return fmt.format(d).replace(',', ' ·');
}

export function monthMatrix(year: number, month: number): (Date | null)[][] {
  const first = new Date(year, month, 1);
  const startDay = (first.getDay() + 6) % 7; // Mon=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
