import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { useToast } from './Toast';
import { todayYmd } from '../../lib/date';
import type { Appointment } from '../../lib/types';

interface Props {
  open: boolean;
  onClose: () => void;
  appointment: Appointment | null;
}

export function RescheduleModal({ open, onClose, appointment }: Props) {
  const qc = useQueryClient();
  const { show } = useToast();
  const [date, setDate] = useState(todayYmd());
  const [time, setTime] = useState('');

  const doctorId = appointment?.doctorId;

  const { data: slots } = useQuery<{ slots: string[] }>({
    queryKey: ['slots', doctorId, date],
    queryFn: () => api.get(`/doctors/${doctorId}/slots`, { params: { date } }).then((r) => r.data),
    enabled: open && !!doctorId && !!date,
  });

  const reschedule = useMutation({
    mutationFn: () =>
      api.patch(`/appointments/${appointment!.id}`, { action: 'reschedule', slotDate: date, slotTime: time }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['consultant-appts'] });
      qc.invalidateQueries({ queryKey: ['doctor-day'] });
      show('Запись перенесена', 'success');
      onClose();
    },
    onError: (e: any) => {
      const msg = e?.response?.status === 409 ? 'Этот слот уже занят' : (e?.response?.data?.error ?? 'Ошибка');
      show(msg, 'error');
    },
  });

  function handleOpen() {
    setDate(todayYmd());
    setTime('');
  }

  // Reset when appointment changes
  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Перенести запись"
      footer={<>
        <button className="btn-ghost" onClick={onClose}>Отмена</button>
        <button
          className="btn-primary"
          onClick={() => reschedule.mutate()}
          disabled={!time || reschedule.isPending}>
          {reschedule.isPending ? <Spinner /> : 'Перенести'}
        </button>
      </>}>
      <div className="space-y-4">
        {/* Current info */}
        {appointment && (
          <div className="rounded-xl bg-gray-50 border border-border px-3 py-2.5 space-y-0.5">
            <p className="text-xs text-muted">Текущая запись</p>
            <p className="font-semibold text-ink text-sm">{appointment.clientName}</p>
            <p className="text-xs text-muted">{appointment.slotDate} · {appointment.slotTime}</p>
          </div>
        )}

        {/* New date */}
        <div>
          <label className="label">Новая дата</label>
          <input
            type="date"
            className="input"
            value={date}
            min={todayYmd()}
            onChange={(e) => { setDate(e.target.value); setTime(''); }}
          />
        </div>

        {/* Time slots */}
        <div>
          <label className="label">Новое время</label>
          {!date ? (
            <p className="text-sm text-muted">Выберите дату</p>
          ) : !slots ? (
            <p className="text-sm text-muted">Загрузка слотов…</p>
          ) : slots.slots.length === 0 ? (
            <p className="text-sm text-muted">Нет свободных слотов на эту дату</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots.slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTime(s)}
                  className={`rounded-card border px-3 py-1.5 text-sm font-medium transition ${
                    time === s
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-white hover:border-primary hover:bg-primary-light'
                  }`}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
