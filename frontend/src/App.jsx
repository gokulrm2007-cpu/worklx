import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';
import { PageTransition, ScrollEnhancements } from './components/UIEffects';

// Public
import LandingPage from './pages/LandingPage';
import WorkersDirectoryPage from './pages/WorkersDirectoryPage';
import WorkerProfilePage from './pages/WorkerProfilePage';

// Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Seeker
import SeekerDashboard from './pages/seeker/SeekerDashboard';
import BookingCreatePage from './pages/seeker/BookingCreatePage';
import SeekerBookingsPage from './pages/seeker/SeekerBookingsPage';
import BookingDetailPage from './pages/seeker/BookingDetailPage';
import PaymentPage from './pages/seeker/PaymentPage';
import PaymentsHistoryPage from './pages/seeker/PaymentsHistoryPage';

// Worker
import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerBookingsPage from './pages/worker/WorkerBookingsPage';
import WorkerProfileEditPage from './pages/worker/WorkerProfileEditPage';
import WorkerEarningsPage from './pages/worker/WorkerEarningsPage';
import WorkerReviewsPage from './pages/worker/WorkerReviewsPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminWorkersPage from './pages/admin/AdminWorkersPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

// Shared Authenticated
import MessagesPage from './pages/MessagesPage';
import NotificationsPage from './pages/NotificationsPage';
import TrackingPage from './pages/TrackingPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL === '/' ? undefined : import.meta.env.BASE_URL}>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" richColors closeButton />
          <ScrollEnhancements />
          <PageTransition>
            <Routes>
              {/* First Page: Login Portal (authenticated users auto-navigate to their dashboard) */}
              <Route path="/" element={<LoginPage initialRole="seeker" />} />

              {/* Public Marketplace Landing & Discovery */}
              <Route path="/home" element={<LandingPage />} />
              <Route path="/workers" element={<WorkersDirectoryPage />} />
              <Route path="/workers/:id" element={<WorkerProfilePage />} />

              {/* Separate Auth Entry Points */}
              <Route path="/login" element={<LoginPage initialRole="seeker" />} />
              <Route path="/login/seeker" element={<LoginPage initialRole="seeker" />} />
              <Route path="/login/worker" element={<LoginPage initialRole="worker" />} />
              <Route path="/login/admin" element={<LoginPage initialRole="admin" />} />
              <Route path="/register" element={<RegisterPage initialRole="seeker" />} />
              <Route path="/register/seeker" element={<RegisterPage initialRole="seeker" />} />
              <Route path="/register/worker" element={<RegisterPage initialRole="worker" />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Seeker Routes */}
              <Route path="/seeker/dashboard" element={<ProtectedRoute allowedRoles={['seeker']}><SeekerDashboard /></ProtectedRoute>} />
              <Route path="/seeker/bookings" element={<ProtectedRoute allowedRoles={['seeker', 'admin']}><SeekerBookingsPage /></ProtectedRoute>} />
              <Route path="/booking/:workerId" element={<ProtectedRoute allowedRoles={['seeker', 'admin']}><BookingCreatePage /></ProtectedRoute>} />
              <Route path="/bookings/:id" element={<ProtectedRoute allowedRoles={['seeker', 'worker', 'admin']}><BookingDetailPage /></ProtectedRoute>} />
              <Route path="/payment/:bookingId" element={<ProtectedRoute allowedRoles={['seeker', 'admin']}><PaymentPage /></ProtectedRoute>} />
              <Route path="/payments" element={<ProtectedRoute allowedRoles={['seeker', 'worker', 'admin']}><PaymentsHistoryPage /></ProtectedRoute>} />

              {/* Worker Routes */}
              <Route path="/worker/dashboard" element={<ProtectedRoute allowedRoles={['worker']}><WorkerDashboard /></ProtectedRoute>} />
              <Route path="/worker/bookings" element={<ProtectedRoute allowedRoles={['worker']}><WorkerBookingsPage /></ProtectedRoute>} />
              <Route path="/worker/profile" element={<ProtectedRoute allowedRoles={['worker']}><WorkerProfileEditPage /></ProtectedRoute>} />
              <Route path="/worker/earnings" element={<ProtectedRoute allowedRoles={['worker']}><WorkerEarningsPage /></ProtectedRoute>} />
              <Route path="/worker/reviews" element={<ProtectedRoute allowedRoles={['worker']}><WorkerReviewsPage /></ProtectedRoute>} />

              {/* Admin Routes (Strictly Admin Only) */}
              <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsersPage /></ProtectedRoute>} />
              <Route path="/admin/workers" element={<ProtectedRoute allowedRoles={['admin']}><AdminWorkersPage /></ProtectedRoute>} />
              <Route path="/admin/bookings" element={<ProtectedRoute allowedRoles={['admin']}><AdminBookingsPage /></ProtectedRoute>} />
              <Route path="/admin/payments" element={<ProtectedRoute allowedRoles={['admin']}><AdminPaymentsPage /></ProtectedRoute>} />
              <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['admin']}><AdminCategoriesPage /></ProtectedRoute>} />
              <Route path="/admin/reviews" element={<ProtectedRoute allowedRoles={['admin']}><AdminReviewsPage /></ProtectedRoute>} />
              <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']}><AdminSettingsPage /></ProtectedRoute>} />

              {/* Shared Authenticated Routes */}
              <Route path="/messages" element={<ProtectedRoute allowedRoles={['seeker', 'worker', 'admin']}><MessagesPage /></ProtectedRoute>} />
              <Route path="/messages/:conversationId" element={<ProtectedRoute allowedRoles={['seeker', 'worker', 'admin']}><MessagesPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute allowedRoles={['seeker', 'worker', 'admin']}><NotificationsPage /></ProtectedRoute>} />
              <Route path="/tracking/:bookingId" element={<ProtectedRoute allowedRoles={['seeker', 'worker', 'admin']}><TrackingPage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute allowedRoles={['seeker', 'worker', 'admin']}><SettingsPage /></ProtectedRoute>} />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PageTransition>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
