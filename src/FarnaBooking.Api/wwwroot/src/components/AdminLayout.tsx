import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { ConfirmDialog } from './ui/ConfirmDialog';

/* ── Nav icons ── */
const IconDashboard = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>;
const IconDoctors   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/><path d="M12 11v3M10.5 12.5h3"/></svg>;
const IconServices  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>;
const IconProblems  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>;
const IconStaff     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IconSms       = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
const IconSlots     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>;
const IconCategories = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/></svg>;
const IconLogoutSvg = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>;
const IconMenu      = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><path d="M3 12h18M3 6h18M3 18h18"/></svg>;
const IconClose     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>;

const links = [
  { to: '/admin/dashboard',   label: 'Дашборд',    Icon: IconDashboard  },
  { to: '/admin/doctors',     label: 'Врачи',      Icon: IconDoctors    },
  { to: '/admin/services',    label: 'Услуги',     Icon: IconServices   },
  { to: '/admin/categories',  label: 'Категории',  Icon: IconCategories },
  { to: '/admin/problems',    label: 'Проблемы',   Icon: IconProblems   },
  { to: '/admin/staff',       label: 'Персонал',   Icon: IconStaff      },
  { to: '/admin/sms',         label: 'SMS',        Icon: IconSms        },
  { to: '/admin/slots',       label: 'Слоты',      Icon: IconSlots      },
];

function SidebarContent({ onNav, onLogout, fullName, role }: {
  onNav: () => void; onLogout: () => void; fullName?: string; role?: string;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <img src="/logo.svg" alt="Farna Euroclinic" className="h-7 w-auto mb-1" />
        <p className="text-xs text-muted capitalize">{role}</p>
      </div>

      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto" aria-label="Навигация">
        {links.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} onClick={onNav}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-card px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-primary-light text-primary' : 'text-ink hover:bg-gray-50 hover:text-primary'
              }`
            }>
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border space-y-1">
        <p className="text-xs text-muted truncate px-1">{fullName}</p>
        <button onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-card px-3 py-2 text-xs text-muted transition-colors hover:bg-red-50 hover:text-red-600">
          <IconLogoutSvg />
          Выйти
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  // Close drawer on route change
  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  function handleLogout() { logout(); navigate('/admin'); }

  return (
    <div className="flex min-h-screen bg-gray-50">

      {/* ── Desktop sidebar ── */}
      <aside className="hidden lg:flex w-56 shrink-0 border-r border-border bg-white flex-col">
        <SidebarContent
          onNav={() => {}}
          onLogout={() => setLogoutOpen(true)}
          fullName={user?.fullName}
          role={user?.role}
        />
      </aside>

      {/* ── Mobile drawer overlay ── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Mobile drawer ── */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transition-transform duration-300 lg:hidden ${
        drawerOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <img src="/logo.svg" alt="Farna Euroclinic" className="h-7 w-auto" />
          <button onClick={() => setDrawerOpen(false)} className="p-1 rounded-lg text-muted hover:text-ink" aria-label="Закрыть меню">
            <IconClose />
          </button>
        </div>
        <div className="h-[calc(100%-56px)]">
          <SidebarContent
            onNav={() => setDrawerOpen(false)}
            onLogout={() => { setDrawerOpen(false); setLogoutOpen(true); }}
            fullName={user?.fullName}
            role={user?.role}
          />
        </div>
      </aside>

      {/* ── Right side ── */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Mobile top bar */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-border sticky top-0 z-30">
          <button onClick={() => setDrawerOpen(true)} className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-gray-100 transition-colors" aria-label="Открыть меню">
            <IconMenu />
          </button>
          <img src="/logo.svg" alt="Farna Euroclinic" className="h-6 w-auto" />
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Выйти из системы"
        message="Вы уверены, что хотите выйти?"
        confirmLabel="Выйти"
        variant="danger"
      />
    </div>
  );
}
