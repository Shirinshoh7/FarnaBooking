import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { RowMenu } from '../../components/ui/RowMenu';
import type { AdminServiceCategory, AdminService, AdminProblem } from '../../lib/types';

function blank() {
  return { nameRu: '', nameTj: '', nameEn: '', type: 'problem' as 'problem' | 'service', isActive: true, order: 0 };
}

export default function Categories() {
  const qc = useQueryClient();
  const { show } = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminServiceCategory | null>(null);
  const [form, setForm] = useState(blank());

  const [assignCat, setAssignCat] = useState<AdminServiceCategory | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const { data: categories, isLoading } = useQuery<AdminServiceCategory[]>({
    queryKey: ['admin-categories'],
    queryFn: () => api.get('/admin/categories').then((r) => r.data),
  });

  const { data: allServices } = useQuery<AdminService[]>({
    queryKey: ['admin-services'],
    queryFn: () => api.get('/admin/services').then((r) => r.data),
  });

  const { data: allProblems } = useQuery<AdminProblem[]>({
    queryKey: ['admin-problems'],
    queryFn: () => api.get('/admin/problems').then((r) => r.data),
  });

  const save = useMutation({
    mutationFn: () => editing
      ? api.put(`/admin/categories/${editing.id}`, form)
      : api.post('/admin/categories', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      setOpen(false);
      show(editing ? 'Категория обновлена' : 'Категория создана', 'success');
    },
    onError: () => show('Ошибка сохранения', 'error'),
  });

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/categories/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-categories'] }); show('Категория удалена', 'success'); },
    onError: () => show('Ошибка удаления', 'error'),
  });

  const assign = useMutation({
    mutationFn: () => {
      if (!assignCat) throw new Error('no category selected');
      const endpoint = assignCat.type === 'service' ? 'services' : 'problems';
      return api.put(`/admin/categories/${assignCat.id}/${endpoint}`, { ids: selectedIds });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      qc.invalidateQueries({ queryKey: ['admin-services'] });
      qc.invalidateQueries({ queryKey: ['admin-problems'] });
      setAssignCat(null);
      show('Сохранено', 'success');
    },
    onError: () => show('Ошибка сохранения', 'error'),
  });

  function openAdd() { setEditing(null); setForm(blank()); setOpen(true); }
  function openEdit(c: AdminServiceCategory) {
    setEditing(c);
    setForm({ nameRu: c.nameRu, nameTj: c.nameTj, nameEn: c.nameEn, type: c.type, isActive: c.isActive, order: c.order });
    setOpen(true);
  }

  function openAssign(c: AdminServiceCategory) {
    setAssignCat(c);
    if (c.type === 'service') {
      setSelectedIds((allServices ?? []).filter((s) => s.categoryIds?.includes(c.id)).map((s) => s.id));
    } else {
      setSelectedIds((allProblems ?? []).filter((p) => p.categoryId === c.id).map((p) => p.id));
    }
  }

  function toggleId(id: number) {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  if (isLoading) return <FullSpinner />;

  const problemCats = categories?.filter((c) => c.type === 'problem') ?? [];
  const serviceCats = categories?.filter((c) => c.type === 'service') ?? [];

  const assignItems = assignCat?.type === 'service'
    ? (allServices ?? []).map((s) => ({ id: s.id, label: s.nameRu, sub: `${s.durationMinutes} мин` }))
    : (allProblems ?? []).map((p) => ({ id: p.id, label: p.labelRu, sub: '' }));

  function CategoryCard({ c }: { c: AdminServiceCategory }) {
    const count = c.type === 'problem' ? c._count?.problems : c._count?.services;
    const countLabel = c.type === 'problem' ? 'проблем' : 'услуг';
    const assignLabel = c.type === 'problem' ? 'Выбрать проблемы' : 'Выбрать услуги';
    return (
      <div className="card flex items-start gap-4">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-ink">{c.nameRu}</span>
            {count !== undefined && (
              <span className="rounded-full bg-primary-light text-primary px-2 py-0.5 text-[11px] font-medium">
                {count} {countLabel}
              </span>
            )}
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-muted">порядок: {c.order}</span>
            {!c.isActive && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-muted">Скрыт</span>
            )}
          </div>
          <p className="text-xs text-muted">{c.nameTj} · {c.nameEn}</p>
          <button
            className="mt-1 text-xs text-primary underline underline-offset-2 hover:opacity-70 transition"
            onClick={() => openAssign(c)}>
            {assignLabel}
          </button>
        </div>
        <RowMenu items={[
          { label: 'Редактировать', onClick: () => openEdit(c) },
          { label: 'Удалить', onClick: () => del.mutate(c.id), variant: 'danger' },
        ]} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Категории</h1>
          <p className="text-sm text-muted mt-0.5">Разделы для проблем и услуг</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Добавить</button>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide">Для проблем / симптомов</h2>
        {!problemCats.length && (
          <div className="card flex flex-col items-center py-8 gap-2 text-center">
            <p className="text-sm text-muted">Нет категорий для проблем</p>
            <button className="btn-ghost text-sm" onClick={() => { setForm({ ...blank(), type: 'problem' }); setEditing(null); setOpen(true); }}>
              + Добавить
            </button>
          </div>
        )}
        {problemCats.map((c) => <CategoryCard key={c.id} c={c} />)}
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide">Для услуг</h2>
        {!serviceCats.length && (
          <div className="card flex flex-col items-center py-8 gap-2 text-center">
            <p className="text-sm text-muted">Нет категорий для услуг</p>
            <button className="btn-ghost text-sm" onClick={() => { setForm({ ...blank(), type: 'service' }); setEditing(null); setOpen(true); }}>
              + Добавить
            </button>
          </div>
        )}
        {serviceCats.map((c) => <CategoryCard key={c.id} c={c} />)}
      </div>

      {/* Edit / Create category modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Редактировать категорию' : 'Новая категория'}
        footer={<>
          <button className="btn-ghost" onClick={() => setOpen(false)}>Отмена</button>
          <button className="btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>Сохранить</button>
        </>}>
        <div className="space-y-3">
          <div>
            <label className="label">Тип категории</label>
            <div className="flex gap-2 mt-1">
              {(['problem', 'service'] as const).map((v) => (
                <button key={v} type="button"
                  onClick={() => setForm({ ...form, type: v })}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition ${
                    form.type === v
                      ? 'border-primary bg-primary text-white'
                      : 'border-border text-muted hover:border-primary'
                  }`}>
                  {v === 'problem' ? 'Для проблем' : 'Для услуг'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Название (RU) *</label>
            <input className="input" placeholder="Женское здоровье и гинекология"
              value={form.nameRu} onChange={(e) => setForm({ ...form, nameRu: e.target.value })} />
          </div>
          <div>
            <label className="label">Название (TJ) *</label>
            <input className="input" placeholder="Саломатии занон ва гинекология"
              value={form.nameTj} onChange={(e) => setForm({ ...form, nameTj: e.target.value })} />
          </div>
          <div>
            <label className="label">Название (EN) *</label>
            <input className="input" placeholder="Women's Health & Gynecology"
              value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </div>
          <div>
            <label className="label">Порядок отображения</label>
            <input className="input" type="number" min={0} value={form.order}
              onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Показывать на сайте
          </label>
        </div>
      </Modal>

      {/* Assign services/problems modal */}
      <Modal
        open={!!assignCat}
        onClose={() => setAssignCat(null)}
        title={assignCat?.type === 'service'
          ? `Услуги в «${assignCat?.nameRu}»`
          : `Проблемы в «${assignCat?.nameRu}»`}
        footer={<>
          <button className="btn-ghost" onClick={() => setAssignCat(null)}>Отмена</button>
          <button className="btn-primary" onClick={() => assign.mutate()} disabled={assign.isPending}>
            Сохранить
          </button>
        </>}>
        <div className="space-y-1 max-h-[60vh] overflow-y-auto pr-1">
          {assignItems.length === 0 && (
            <p className="text-sm text-muted py-4 text-center">Список пуст</p>
          )}
          {assignItems.map((item) => {
            const checked = selectedIds.includes(item.id);
            return (
              <label key={item.id}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 cursor-pointer transition ${
                  checked ? 'bg-primary-light' : 'hover:bg-gray-50'
                }`}>
                <input type="checkbox" className="accent-primary w-4 h-4 shrink-0"
                  checked={checked} onChange={() => toggleId(item.id)} />
                <span className="flex-1 text-sm font-medium text-ink">{item.label}</span>
                {item.sub && <span className="text-xs text-muted">{item.sub}</span>}
              </label>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
