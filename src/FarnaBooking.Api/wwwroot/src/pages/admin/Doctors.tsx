import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, assetUrl } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import type { AdminDoctor, AdminService } from '../../lib/types';
import { DEFAULT_WORKING_HOURS, type WorkingHoursMap } from './workingHours';
import { RowMenu } from '../../components/ui/RowMenu';

const DAYS = ['mon','tue','wed','thu','fri','sat','sun'] as const;
const DAY_LABELS: Record<string, string> = { mon:'Пн', tue:'Вт', wed:'Ср', thu:'Чт', fri:'Пт', sat:'Сб', sun:'Вс' };

export default function Doctors() {
  const qc = useQueryClient();
  const { show } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDoctor | null>(null);
  const [form, setForm] = useState(blankForm());
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const { data: doctors, isLoading } = useQuery<AdminDoctor[]>({
    queryKey: ['admin-doctors'],
    queryFn: () => api.get('/admin/doctors').then((r) => r.data),
  });
  const { data: services } = useQuery<AdminService[]>({
    queryKey: ['admin-services'],
    queryFn: () => api.get('/admin/services').then((r) => r.data),
  });

  const save = useMutation({
    mutationFn: async () => {
      const body = { ...form, serviceIds: form.serviceIds };
      let doctor: AdminDoctor;
      if (editing) {
        doctor = (await api.put(`/admin/doctors/${editing.id}`, body)).data;
      } else {
        doctor = (await api.post('/admin/doctors', body)).data;
      }
      if (photoFile) {
        const fd = new FormData(); fd.append('photo', photoFile);
        await api.post(`/admin/doctors/${doctor.id}/photo`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-doctors'] }); setOpen(false); show('Врач сохранён', 'success'); },
    onError: () => show('Ошибка сохранения', 'error'),
  });

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/doctors/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-doctors'] }); show('Врач удалён', 'success'); },
  });

  function openAdd() { setEditing(null); setForm(blankForm()); setPhotoFile(null); setOpen(true); }
  function openEdit(d: AdminDoctor) {
    setEditing(d);
    setForm({ fullName: d.fullName, specialty: d.specialty, phone: d.phone ?? '', bioRu: d.bioRu ?? '', bioTj: d.bioTj ?? '', bioEn: d.bioEn ?? '', isActive: d.isActive, workingHours: d.workingHours, serviceIds: d.serviceIds });
    setPhotoFile(null); setOpen(true);
  }

  if (isLoading) return <FullSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">Врачи</h1>
        <button className="btn-primary" onClick={openAdd}>+ Добавить врача</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {doctors?.map((d) => (
          <div key={d.id} className="card flex gap-3">
            {d.photoUrl ? (
              <img src={assetUrl(d.photoUrl)} alt={d.fullName} className="h-14 w-14 rounded-full object-cover shrink-0" />
            ) : (
              <div className="h-14 w-14 rounded-full bg-primary-light flex items-center justify-center text-primary shrink-0">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                </svg>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-ink truncate">{d.fullName}</p>
              <p className="text-sm text-muted">{d.specialty}</p>
              <p className={`text-xs mt-1 ${d.isActive ? 'text-primary' : 'text-muted'}`}>{d.isActive ? 'Активен' : 'Неактивен'}</p>
            </div>
            <RowMenu items={[
              { label: 'Редактировать', onClick: () => openEdit(d) },
              { label: 'Удалить', onClick: () => del.mutate(d.id), variant: 'danger' },
            ]} />
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Редактировать врача' : 'Новый врач'} wide
        footer={<>
          <button className="btn-ghost" onClick={() => setOpen(false)}>Отмена</button>
          <button className="btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>Сохранить</button>
        </>}>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="label">Имя *</label><input className="input" value={form.fullName} onChange={(e) => setForm({...form, fullName: e.target.value})} /></div>
            <div><label className="label">Специализация *</label><input className="input" value={form.specialty} onChange={(e) => setForm({...form, specialty: e.target.value})} /></div>
          </div>
          <div><label className="label">Телефон</label><input className="input" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} /></div>
          <div><label className="label">Фото (PNG/JPG)</label><input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} /></div>
          <div><label className="label">Bio (RU)</label><textarea className="input" rows={2} value={form.bioRu} onChange={(e) => setForm({...form, bioRu: e.target.value})} /></div>
          <div><label className="label">Bio (TJ)</label><textarea className="input" rows={2} value={form.bioTj} onChange={(e) => setForm({...form, bioTj: e.target.value})} /></div>
          <div><label className="label">Bio (EN)</label><textarea className="input" rows={2} value={form.bioEn} onChange={(e) => setForm({...form, bioEn: e.target.value})} /></div>

          <div>
            <label className="label">Услуги</label>
            <div className="flex flex-wrap gap-2">
              {services?.map((s) => {
                const on = form.serviceIds.includes(s.id);
                return (
                  <button key={s.id} type="button"
                    onClick={() => setForm({ ...form, serviceIds: on ? form.serviceIds.filter((x) => x !== s.id) : [...form.serviceIds, s.id] })}
                    className={`rounded-full border px-3 py-1 text-xs transition ${on ? 'border-primary bg-primary text-white' : 'border-border text-muted hover:border-primary'}`}>
                    {s.nameRu}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label">Часы работы</label>
            <div className="grid gap-2">
              {DAYS.map((day) => {
                const wh = form.workingHours;
                const hours = wh[day];
                return (
                  <div key={day} className="flex items-center gap-2 text-sm">
                    <span className="w-7 text-muted">{DAY_LABELS[day]}</span>
                    <input type="checkbox" checked={!!hours}
                      onChange={(e) => setForm({ ...form, workingHours: { ...wh, [day]: e.target.checked ? { open: '09:00', close: '18:00' } : null } as WorkingHoursMap })} />
                    {hours && (
                      <>
                        <input className="input w-24 py-1 text-xs" type="time" value={hours.open}
                          onChange={(e) => setForm({ ...form, workingHours: { ...wh, [day]: { ...hours, open: e.target.value } } as WorkingHoursMap })} />
                        <span className="text-muted">—</span>
                        <input className="input w-24 py-1 text-xs" type="time" value={hours.close}
                          onChange={(e) => setForm({ ...form, workingHours: { ...wh, [day]: { ...hours, close: e.target.value } } as WorkingHoursMap })} />
                      </>
                    )}
                    {!hours && <span className="text-muted text-xs">Выходной</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({...form, isActive: e.target.checked})} />
            Активен
          </label>
        </div>
      </Modal>
    </div>
  );
}

function blankForm() {
  return {
    fullName: '', specialty: '', phone: '',
    bioRu: '', bioTj: '', bioEn: '',
    isActive: true, workingHours: DEFAULT_WORKING_HOURS as WorkingHoursMap, serviceIds: [] as number[],
  };
}
