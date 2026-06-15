import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { FullSpinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { Spinner } from '../../components/ui/Spinner';
import type { StaffUser, AdminDoctor } from '../../lib/types';
import { RowMenu } from '../../components/ui/RowMenu';

function genPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function PasswordField({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        className="input pr-10"
        type={show ? 'text' : 'password'}
        autoComplete="new-password"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" onClick={() => setShow((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors"
        aria-label={show ? 'Скрыть пароль' : 'Показать пароль'}>
        <EyeIcon open={show} />
      </button>
    </div>
  );
}

function CredentialBox({ login, password, title }: { login: string; password: string; title: string }) {
  return (
    <div className="rounded-card bg-primary-light p-4 space-y-2 text-center">
      <p className="text-sm font-medium text-primary">{title}</p>
      <div className="rounded-card bg-white border border-border p-3 space-y-1 text-left">
        <p className="text-xs text-muted">Логин</p>
        <p className="font-mono font-bold text-ink select-all">{login}</p>
      </div>
      <div className="rounded-card bg-white border border-border p-3 space-y-1 text-left">
        <p className="text-xs text-muted">Пароль</p>
        <p className="font-mono font-bold text-ink select-all">{password}</p>
      </div>
      <p className="text-xs text-muted">Скопируйте и передайте сотруднику</p>
    </div>
  );
}

export default function Staff() {
  const qc = useQueryClient();
  const { show } = useToast();

  // Create state
  const [createOpen, setCreateOpen] = useState(false);
  const [created, setCreated] = useState<{ login: string; password: string } | null>(null);
  const [form, setForm] = useState({ role: 'consultant' as 'consultant' | 'doctor', fullName: '', phone: '', doctorId: '', sendSms: false });

  // Edit state
  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState<StaffUser | null>(null);
  const [editForm, setEditForm] = useState({ fullName: '', phone: '', login: '', password: '' });
  const [editErrors, setEditErrors] = useState<{ login?: string; password?: string }>({});
  const [savedPassword, setSavedPassword] = useState<string | null>(null);

  const { data: users, isLoading } = useQuery<StaffUser[]>({
    queryKey: ['admin-users'], queryFn: () => api.get('/admin/users').then((r) => r.data),
  });
  const { data: doctors } = useQuery<AdminDoctor[]>({
    queryKey: ['admin-doctors'], queryFn: () => api.get('/admin/doctors').then((r) => r.data),
  });

  const create = useMutation({
    mutationFn: () => api.post('/admin/users', {
      role: form.role, fullName: form.fullName.trim(), phone: form.phone || null,
      doctorId: form.role === 'doctor' && form.doctorId ? Number(form.doctorId) : undefined,
      sendSms: form.sendSms,
    }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setCreated({ login: r.data.login, password: r.data.password });
      show('Аккаунт создан', 'success');
    },
    onError: (e: any) => show(e?.response?.data?.error ?? 'Ошибка', 'error'),
  });

  const update = useMutation({
    mutationFn: () => {
      const body: Record<string, string> = {};
      if (editForm.fullName.trim()) body.fullName = editForm.fullName.trim();
      if (editForm.phone.trim()) body.phone = editForm.phone.trim();
      if (editForm.login.trim()) body.login = editForm.login.trim();
      if (editForm.password.trim()) body.password = editForm.password.trim();
      return api.put(`/admin/users/${editUser!.id}`, body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      if (editForm.password.trim()) {
        setSavedPassword(editForm.password.trim());
      } else {
        setEditOpen(false);
        show('Данные обновлены', 'success');
      }
    },
    onError: (e: any) => {
      const fieldErrors = e?.response?.data?.details?.fieldErrors ?? {};
      const errs: typeof editErrors = {};
      if (fieldErrors.login?.length)    errs.login    = fieldErrors.login[0];
      if (fieldErrors.password?.length) errs.password = fieldErrors.password[0];
      if (Object.keys(errs).length) {
        setEditErrors(errs);
      } else {
        show(e?.response?.data?.error ?? 'Ошибка при сохранении', 'error');
      }
    },
  });

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/users/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); show('Удалено', 'success'); },
  });

  function openEdit(u: StaffUser) {
    setEditUser(u);
    setEditForm({ fullName: u.fullName, phone: u.phone ?? '', login: u.login, password: '' });
    setEditErrors({});
    setSavedPassword(null);
    setEditOpen(true);
  }

  function closeEdit() {
    setEditOpen(false);
    setSavedPassword(null);
  }

  function submitEdit() {
    const errs: typeof editErrors = {};
    const login = editForm.login.trim();
    const pw    = editForm.password.trim();
    if (!login)           errs.login    = 'Логин не может быть пустым';
    else if (login.length < 3) errs.login = 'Минимум 3 символа';
    if (pw && pw.length < 6)   errs.password = 'Минимум 6 символов';
    if (Object.keys(errs).length) { setEditErrors(errs); return; }
    setEditErrors({});
    update.mutate();
  }

  function fillGenerated() {
    const pw = genPassword();
    setEditForm((f) => ({ ...f, password: pw }));
    setEditErrors({});
  }

  if (isLoading) return <FullSpinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">Персонал</h1>
        <button className="btn-primary" onClick={() => { setCreated(null); setCreateOpen(true); }}>+ Создать аккаунт</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="py-2 pr-4">Имя</th>
              <th className="py-2 pr-4">Роль</th>
              <th className="py-2 pr-4 hidden sm:table-cell">Логин</th>
              <th className="py-2 pr-4 hidden md:table-cell">Телефон</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0">
                <td className="py-2 pr-4">
                  <p className="font-medium text-ink">{u.fullName}</p>
                  <p className="text-xs font-mono text-muted sm:hidden">{u.login}</p>
                </td>
                <td className="py-2 pr-4"><RoleBadge role={u.role} /></td>
                <td className="py-2 pr-4 font-mono text-muted hidden sm:table-cell">{u.login}</td>
                <td className="py-2 pr-4 text-muted hidden md:table-cell">{u.phone ?? '—'}</td>
                <td className="py-2 text-right">
                  <RowMenu items={[
                    { label: 'Редактировать', onClick: () => openEdit(u) },
                    { label: 'Удалить', onClick: () => del.mutate(u.id), variant: 'danger' },
                  ]} />
                </td>
              </tr>
            ))}
            {!users?.length && (
              <tr><td colSpan={5} className="py-8 text-center text-muted">Нет персонала</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ── Create modal ── */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Создать аккаунт"
        footer={!created ? (
          <>
            <button className="btn-ghost" onClick={() => setCreateOpen(false)}>Отмена</button>
            <button className="btn-primary" onClick={() => create.mutate()} disabled={create.isPending}>
              {create.isPending ? <Spinner /> : 'Создать'}
            </button>
          </>
        ) : (
          <button className="btn-primary" onClick={() => setCreateOpen(false)}>Закрыть</button>
        )}>
        {!created ? (
          <div className="space-y-3">
            <div>
              <label className="label">Роль</label>
              <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as any })}>
                <option value="consultant">Консультант</option>
                <option value="doctor">Врач</option>
              </select>
            </div>
            <div>
              <label className="label">Полное имя *</label>
              <input className="input" autoComplete="off" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div>
              <label className="label">Телефон</label>
              <input className="input" type="tel" autoComplete="off" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            {form.role === 'doctor' && (
              <div>
                <label className="label">Врач (аккаунт для)</label>
                <select className="input" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                  <option value="">Выберите врача…</option>
                  {doctors?.map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
                </select>
              </div>
            )}
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.sendSms} onChange={(e) => setForm({ ...form, sendSms: e.target.checked })} />
              Отправить логин/пароль по SMS
            </label>
          </div>
        ) : (
          <CredentialBox login={created.login} password={created.password} title="Аккаунт создан. Сохраните данные:" />
        )}
      </Modal>

      {/* ── Edit modal ── */}
      <Modal open={editOpen} onClose={closeEdit} title={`Изменить: ${editUser?.fullName}`}
        footer={savedPassword ? (
          <button className="btn-primary" onClick={closeEdit}>Готово</button>
        ) : (
          <>
            <button className="btn-ghost" onClick={closeEdit}>Отмена</button>
            <button className="btn-primary" onClick={submitEdit} disabled={update.isPending}>
              {update.isPending ? <Spinner /> : 'Сохранить'}
            </button>
          </>
        )}>

        {savedPassword ? (
          <CredentialBox
            login={editForm.login || editUser?.login || ''}
            password={savedPassword}
            title="Пароль успешно изменён"
          />
        ) : (
          <div className="space-y-3">
            <div>
              <label className="label">Полное имя</label>
              <input className="input" autoComplete="off"
                value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} />
            </div>
            <div>
              <label className="label">Телефон</label>
              <input className="input" type="tel" autoComplete="off"
                value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">Логин</label>
              <input
                className={`input ${editErrors.login ? 'input-error' : ''}`}
                autoComplete="username"
                value={editForm.login}
                onChange={(e) => { setEditForm({ ...editForm, login: e.target.value }); setEditErrors((p) => ({ ...p, login: undefined })); }}
              />
              {editErrors.login && <p className="field-error">{editErrors.login}</p>}
            </div>

            {/* Password section */}
            <div className="rounded-card border border-border p-3 space-y-2 bg-gray-50">
              <div className="flex items-center justify-between">
                <label className="label mb-0">Новый пароль</label>
                <button type="button" onClick={fillGenerated}
                  className="text-xs text-primary hover:underline font-medium">
                  Сгенерировать
                </button>
              </div>
              <PasswordField
                value={editForm.password}
                onChange={(v) => { setEditForm({ ...editForm, password: v }); setEditErrors({}); }}
                placeholder="Оставьте пустым, чтобы не менять"
              />
              {editErrors.password && (
                <p className="field-error">{editErrors.password}</p>
              )}
              {!editErrors.password && (
                <p className="text-xs text-muted">Минимум 6 символов. После сохранения новый пароль будет показан.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${role === 'doctor' ? 'bg-blue-50 text-blue-600' : 'bg-yellow-50 text-yellow-700'}`}>
      {role === 'doctor' ? 'Врач' : 'Консультант'}
    </span>
  );
}
