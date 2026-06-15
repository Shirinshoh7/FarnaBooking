import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useState } from 'react';

const DURATIONS = [15, 30, 45, 60] as const;

export default function SlotsPage() {
  const qc = useQueryClient();
  const { show } = useToast();

  const { data, isLoading } = useQuery<{ slotDurationMinutes: number }>({
    queryKey: ['admin-config'],
    queryFn: () => api.get('/admin/config').then((r) => r.data),
  });

  const [selected, setSelected] = useState<number | null>(null);
  const current = selected ?? data?.slotDurationMinutes ?? 30;

  const save = useMutation({
    mutationFn: () => api.put('/admin/config', { slotDurationMinutes: current }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-config'] }); show('Сохранено', 'success'); },
    onError: () => show('Ошибка', 'error'),
  });

  if (isLoading) return <FullSpinner />;

  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-bold text-ink">Настройка слотов</h1>
      <div className="card space-y-4">
        <p className="font-medium text-ink">Длительность слота (глобально для всех врачей)</p>
        <div className="flex gap-3">
          {DURATIONS.map((d) => (
            <button key={d}
              onClick={() => setSelected(d)}
              className={`flex-1 rounded-card border py-3 text-sm font-medium transition ${current === d ? 'border-primary bg-primary text-white' : 'border-border text-ink hover:border-primary'}`}>
              {d} мин
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">
          Пример для {current} мин: 09:00, {current === 15 ? '09:15' : current === 30 ? '09:30' : current === 45 ? '09:45' : '10:00'}…
        </p>
        <button className="btn-primary w-full" onClick={() => save.mutate()} disabled={save.isPending}>
          Сохранить
        </button>
      </div>
    </div>
  );
}
