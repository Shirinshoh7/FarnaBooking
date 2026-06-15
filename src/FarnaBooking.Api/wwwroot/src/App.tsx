import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { RequireAuth } from './components/RequireAuth';
import AdminLayout from './components/AdminLayout';
import { FullSpinner } from './components/ui/Spinner';
import LoginPage from './pages/auth/LoginPage';
import BookingPage from './pages/booking/index';

// Admin pages — lazy loaded (пациенты не грузят admin-код)
const Dashboard       = lazy(() => import('./pages/admin/Dashboard'));
const Doctors         = lazy(() => import('./pages/admin/Doctors'));
const Services        = lazy(() => import('./pages/admin/Services'));
const Staff           = lazy(() => import('./pages/admin/Staff'));
const SmsPage         = lazy(() => import('./pages/admin/Sms'));
const SlotsPage       = lazy(() => import('./pages/admin/Slots'));
const ProblemsPage    = lazy(() => import('./pages/admin/Problems'));
const CategoriesPage  = lazy(() => import('./pages/admin/Categories'));

const ConsultantDashboard = lazy(() => import('./pages/consultant/Dashboard'));
const DoctorDashboard     = lazy(() => import('./pages/doctor/Dashboard'));

const Fallback = <FullSpinner label="Загрузка..." />;

export default function App() {
  return (
    <Routes>
      {/* Public booking widget — не lazy, это главная страница */}
      <Route path="/booking" element={<BookingPage />} />

      {/* Login */}
      <Route path="/admin" element={<LoginPage />} />

      {/* Admin panel */}
      <Route element={<RequireAuth roles={['admin']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard"  element={<Suspense fallback={Fallback}><Dashboard /></Suspense>} />
          <Route path="/admin/doctors"    element={<Suspense fallback={Fallback}><Doctors /></Suspense>} />
          <Route path="/admin/services"   element={<Suspense fallback={Fallback}><Services /></Suspense>} />
          <Route path="/admin/staff"      element={<Suspense fallback={Fallback}><Staff /></Suspense>} />
          <Route path="/admin/sms"        element={<Suspense fallback={Fallback}><SmsPage /></Suspense>} />
          <Route path="/admin/slots"      element={<Suspense fallback={Fallback}><SlotsPage /></Suspense>} />
          <Route path="/admin/categories" element={<Suspense fallback={Fallback}><CategoriesPage /></Suspense>} />
          <Route path="/admin/problems"   element={<Suspense fallback={Fallback}><ProblemsPage /></Suspense>} />
        </Route>
      </Route>

      {/* Consultant cabinet */}
      <Route element={<RequireAuth roles={['consultant']} />}>
        <Route path="/consultant" element={<Suspense fallback={Fallback}><ConsultantDashboard /></Suspense>} />
      </Route>

      {/* Doctor cabinet */}
      <Route element={<RequireAuth roles={['doctor']} />}>
        <Route path="/doctor" element={<Suspense fallback={Fallback}><DoctorDashboard /></Suspense>} />
      </Route>

      <Route path="/" element={<Navigate to="/booking" replace />} />
      <Route path="*" element={<Navigate to="/booking" replace />} />
    </Routes>
  );
}
