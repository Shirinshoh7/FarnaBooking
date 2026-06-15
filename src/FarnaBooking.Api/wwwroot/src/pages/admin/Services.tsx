import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import type { AdminService, AdminDoctor, AdminServiceCategory } from '../../lib/types';
import { RowMenu } from '../../components/ui/RowMenu';

export default function Services() {
  const qc = useQueryClient();
  const { show } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminService | null>(null);
  const [form, setForm] = useState(blank());

  const { data: services, isLoading } = useQuery<AdminService[]>({
    queryKey: ['admin-services'],
    queryFn: () => api.get('/admin/services').then((r) => r.data),
  });
  const { data: doctors } = useQuery<AdminDoctor[]>({
    queryKey: ['admin-doctors'],
    queryFn: () => api.get('/admin/doctors').then((r) => r.data),
  });
  const { data: categories } = useQuery<AdminServiceCategory[]>({
    queryKey: ['admin-categories'],
    queryFn: () => api.get('/admin/categories').then((r) => r.data),
  });
  const serviceCategories = categories?.filter((c) => c.type === 'service') ?? [];

  const save = useMutation({
    mutationFn: () => editing
      ? api.put(`/admin/services/${editing.id}`, form)
      : api.post('/admin/services', form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-services'] }); setOpen(false); show('Услуга сохранена', 'success'); },
    onError: () => show('Ошибка', 'error'),
  });
  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/services/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-services'] }); show('Услуга удалена', 'success'); },
  });

  function openAdd() { setEditing(null); setForm(blank()); setOpen(true); }
  function openEdit(s: AdminService) { setEditing(s); setForm({ nameRu: s.nameRu, nameTj: s.nameTj, nameEn: s.nameEn, durationMinutes: s.durationMinutes, targetGender: s.targetGender, isActive: s.isActive, categoryIds: s.categoryIds ?? [], doctorIds: s.doctorIds }); setOpen(true); }

  if (isLoading) return <FullSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">Услуги</h1>
        <button className="btn-primary" onClick={openAdd}>+ Добавить</button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-muted">
            <th className="py-2 pr-4">Название</th>
            <th className="py-2 pr-4 hidden md:table-cell">Категория</th>
            <th className="py-2 pr-4 hidden sm:table-cell">Длит.</th>
            <th className="py-2 pr-4 hidden sm:table-cell">Пол</th>
            <th className="py-2 pr-4">Статус</th>
            <th className="py-2"></th>
          </tr></thead>
          <tbody>
            {services?.map((s) => (
              <tr key={s.id} className="border-b border-border last:border-0">
                <td className="py-2 pr-4">
                  <p className="font-medium text-ink">{s.nameRu}</p>
                  <p className="text-xs text-muted sm:hidden">{s.durationMinutes} мин</p>
                </td>
                <td className="py-2 pr-4 hidden md:table-cell">
                  {s.categoryIds?.length
                    ? <span className="text-xs text-primary font-medium">{s.categoryIds.map((cid) => serviceCategories.find((c) => c.id === cid)?.nameRu ?? `#${cid}`).join(', ')}</span>
                    : <span className="text-xs text-muted">—</span>}
                </td>
                <td className="py-2 pr-4 text-muted hidden sm:table-cell">{s.durationMinutes} мин</td>
                <td className="py-2 pr-4 hidden sm:table-cell">
                  {s.targetGender === 'male' && <span className="text-xs text-blue-600 font-medium">♂ Муж</span>}
                  {s.targetGender === 'female' && <span className="text-xs text-pink-600 font-medium">♀ Жен</span>}
                  {!s.targetGender && <span className="text-xs text-muted">Все</span>}
                </td>
                <td className="py-2 pr-4">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.isActive ? 'bg-primary-light text-primary' : 'bg-gray-100 text-muted'}`}>
                    {s.isActive ? 'Активна' : 'Нет'}
                  </span>
                </td>
                <td className="py-2 text-right">
                  <RowMenu items={[
                    { label: 'Редактировать', onClick: () => openEdit(s) },
                    { label: 'Удалить', onClick: () => del.mutate(s.id), variant: 'danger' },
                  ]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Редактировать услугу' : 'Новая услуга'}
        footer={<>
          <button className="btn-ghost" onClick={() => setOpen(false)}>Отмена</button>
          <button className="btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>Сохранить</button>
        </>}>
        <div className="space-y-3">
          <div><label className="label">Название (RU)*</label><input className="input" value={form.nameRu} onChange={(e) => setForm({...form, nameRu: e.target.value})} /></div>
          <div><label className="label">Название (TJ)*</label><input className="input" value={form.nameTj} onChange={(e) => setForm({...form, nameTj: e.target.value})} /></div>
          <div><label className="label">Название (EN)*</label><input className="input" value={form.nameEn} onChange={(e) => setForm({...form, nameEn: e.target.value})} /></div>
          <div><label className="label">Длительность (мин)</label>
            <input className="input" type="number" min={5} step={5} value={form.durationMinutes} onChange={(e) => setForm({...form, durationMinutes: Number(e.target.value)})} />
          </div>
          <div>
            <label className="label">Для кого (пол)</label>
            <div className="flex gap-2 mt-1">
              {(['', 'male', 'female'] as const).map((v) => (
                <button key={v} type="button"
                  onClick={() => setForm({ ...form, targetGender: v === '' ? null : v })}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition ${
                    (form.targetGender ?? '') === v
                      ? 'border-primary bg-primary text-white'
                      : 'border-border text-muted hover:border-primary'
                  }`}>
                  {v === '' ? 'Все' : v === 'male' ? '♂ Мужской' : '♀ Женский'}
                </button>
              ))}
            </div>
          </div>
          {serviceCategories.length > 0 && (
            <div>
              <label className="label">Категории (можно выбрать несколько)</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {serviceCategories.map((c) => {
                  const on = form.categoryIds.includes(c.id);
                  return (
                    <button key={c.id} type="button"
                      onClick={() => setForm({ ...form, categoryIds: on ? form.categoryIds.filter((x) => x !== c.id) : [...form.categoryIds, c.id] })}
                      className={`rounded-full border px-3 py-1 text-xs transition ${on ? 'border-primary bg-primary text-white' : 'border-border text-muted hover:border-primary'}`}>
                      {c.nameRu}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div>
            <label className="label">Врачи</label>
            <div className="flex flex-wrap gap-2">
              {doctors?.map((d) => {
                const on = form.doctorIds.includes(d.id);
                return (
                  <button key={d.id} type="button"
                    onClick={() => setForm({ ...form, doctorIds: on ? form.doctorIds.filter((x) => x !== d.id) : [...form.doctorIds, d.id] })}
                    className={`rounded-full border px-3 py-1 text-xs transition ${on ? 'border-primary bg-primary text-white' : 'border-border text-muted hover:border-primary'}`}>
                    {d.fullName}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({...form, isActive: e.target.checked})} />
            Активна
          </label>
        </div>
      </Modal>
    </div>
  );
}

function blank() {
  return { nameRu: '', nameTj: '', nameEn: '', durationMinutes: 30, targetGender: null as 'male' | 'female' | null, isActive: true, categoryIds: [] as number[], doctorIds: [] as number[] };
}
