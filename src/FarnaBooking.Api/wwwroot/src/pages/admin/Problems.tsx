import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { RowMenu } from '../../components/ui/RowMenu';
import type { AdminProblem, AdminDoctor, AdminServiceCategory } from '../../lib/types';

function blank() {
  return { labelRu: '', labelTj: '', labelEn: '', targetGender: null as 'male' | 'female' | null, isActive: true, order: 0, categoryId: null as number | null, doctorIds: [] as number[] };
}

export default function Problems() {
  const qc = useQueryClient();
  const { show } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProblem | null>(null);
  const [form, setForm] = useState(blank());

  const { data: problems, isLoading } = useQuery<AdminProblem[]>({
    queryKey: ['admin-problems'],
    queryFn: () => api.get('/admin/problems').then((r) => r.data),
  });
  const { data: doctors } = useQuery<AdminDoctor[]>({
    queryKey: ['admin-doctors'],
    queryFn: () => api.get('/admin/doctors').then((r) => r.data),
  });
  const { data: categories } = useQuery<AdminServiceCategory[]>({
    queryKey: ['admin-categories'],
    queryFn: () => api.get('/admin/categories').then((r) => r.data),
  });

  const save = useMutation({
    mutationFn: () => editing
      ? api.put(`/admin/problems/${editing.id}`, form)
      : api.post('/admin/problems', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-problems'] });
      setOpen(false);
      show(editing ? 'Проблема обновлена' : 'Проблема создана', 'success');
    },
    onError: () => show('Ошибка сохранения', 'error'),
  });

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/problems/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-problems'] }); show('Проблема удалена', 'success'); },
  });

  function openAdd() { setEditing(null); setForm(blank()); setOpen(true); }
  function openEdit(p: AdminProblem) {
    setEditing(p);
    setForm({ labelRu: p.labelRu, labelTj: p.labelTj, labelEn: p.labelEn, targetGender: p.targetGender, isActive: p.isActive, order: p.order, categoryId: p.categoryId, doctorIds: p.doctorIds });
    setOpen(true);
  }

  function toggleDoctor(id: number) {
    setForm((f) => ({
      ...f,
      doctorIds: f.doctorIds.includes(id) ? f.doctorIds.filter((x) => x !== id) : [...f.doctorIds, id],
    }));
  }

  if (isLoading) return <FullSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Проблемы</h1>
          <p className="text-sm text-muted mt-0.5">Список проблем которые решает клиника — пациент выбирает проблему и видит нужных врачей</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Добавить</button>
      </div>

      {!problems?.length && (
        <div className="card flex flex-col items-center py-16 gap-2 text-center">
          <p className="font-medium text-ink">Проблемы ещё не добавлены</p>
          <p className="text-sm text-muted">Добавьте первую проблему — пациенты увидят список при онлайн записи</p>
          <button className="btn-primary mt-2" onClick={openAdd}>Добавить проблему</button>
        </div>
      )}

      <div className="space-y-2">
        {problems?.map((p) => (
          <div key={p.id} className="card flex items-start gap-4">
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-ink">{p.labelRu}</span>
                {p.targetGender === 'male' && <span className="rounded-full bg-blue-50 text-blue-600 px-2 py-0.5 text-[11px] font-medium">♂ Муж</span>}
                {p.targetGender === 'female' && <span className="rounded-full bg-pink-50 text-pink-600 px-2 py-0.5 text-[11px] font-medium">♀ Жен</span>}
                {!p.isActive && (
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-muted">Скрыт</span>
                )}
              </div>
              <p className="text-xs text-muted">{p.labelTj} · {p.labelEn}</p>
              {p.categoryId && (
                <p className="text-xs text-primary font-medium">
                  {categories?.find((c) => c.id === p.categoryId)?.nameRu ?? `Категория #${p.categoryId}`}
                </p>
              )}
              {p.doctorIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {p.doctorIds.map((id) => {
                    const doc = doctors?.find((d) => d.id === id);
                    return doc ? (
                      <span key={id} className="rounded-full bg-primary-light text-primary px-2 py-0.5 text-xs font-medium">
                        {doc.fullName}
                      </span>
                    ) : null;
                  })}
                </div>
              ) : (
                <p className="text-xs text-error pt-0.5">Врачи не привязаны</p>
              )}
            </div>
            <RowMenu items={[
              { label: 'Редактировать', onClick: () => openEdit(p) },
              { label: 'Удалить', onClick: () => del.mutate(p.id), variant: 'danger' },
            ]} />
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Редактировать проблему' : 'Новая проблема'}
        footer={<>
          <button className="btn-ghost" onClick={() => setOpen(false)}>Отмена</button>
          <button className="btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>Сохранить</button>
        </>}>
        <div className="space-y-3">
          <div>
            <label className="label">Название (RU) *</label>
            <input className="input" placeholder="Беременность / планирование"
              value={form.labelRu} onChange={(e) => setForm({ ...form, labelRu: e.target.value })} />
          </div>
          <div>
            <label className="label">Название (TJ) *</label>
            <input className="input" placeholder="Ҳомиладорӣ / банақшагирӣ"
              value={form.labelTj} onChange={(e) => setForm({ ...form, labelTj: e.target.value })} />
          </div>
          <div>
            <label className="label">Название (EN) *</label>
            <input className="input" placeholder="Pregnancy / planning"
              value={form.labelEn} onChange={(e) => setForm({ ...form, labelEn: e.target.value })} />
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

          <div>
            <label className="label">Категория</label>
            <select className="input" value={form.categoryId ?? ''}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">— Без категории —</option>
              {categories?.filter((c) => c.type === 'problem').map((c) => (
                <option key={c.id} value={c.id}>{c.nameRu}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Порядок отображения</label>
            <input className="input" type="number" min={0} value={form.order}
              onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
          </div>

          <div>
            <label className="label">Врачи этого раздела</label>
            {doctors?.filter((d) => d.isActive).length === 0 && (
              <p className="text-sm text-muted">Нет активных врачей</p>
            )}
            <div className="flex flex-wrap gap-2 mt-1">
              {doctors?.filter((d) => d.isActive).map((d) => {
                const selected = form.doctorIds.includes(d.id);
                return (
                  <button key={d.id} type="button" onClick={() => toggleDoctor(d.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      selected ? 'border-primary bg-primary text-white' : 'border-border text-muted hover:border-primary'
                    }`}>
                    {d.fullName}
                    {selected && <span className="ml-1 opacity-70">· {d.specialty}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Показывать на сайте
          </label>
        </div>
      </Modal>
    </div>
  );
}
