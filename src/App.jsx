import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { ProtectedRoute, GuestRoute } from '@/components/layout/ProtectedRoute'
import Layout from '@/components/layout/Layout'
import { useToast, ToastContainer } from '@/hooks/useToast'

import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import DashboardPage from '@/pages/DashboardPage'
import ProfilePage from '@/pages/ProfilePage'
import QuizzesPage from '@/pages/QuizzesPage'
import QuizPlayPage from '@/pages/QuizPlayPage'
import OrganizerPage from '@/pages/OrganizerPage'
import QuizBuilderPage from '@/pages/QuizBuilderPage'
import QuizResultsPage from '@/pages/QuizResultsPage'
import AdminPage from '@/pages/AdminPage'

function AppRoutes() {
  const { toasts, toast, dismiss } = useToast()
  const toastEl = <ToastContainer toasts={toasts} dismiss={dismiss} />

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />

      {/* Protected */}
      <Route element={
        <ProtectedRoute>
          <Layout toastContainerEl={toastEl} />
        </ProtectedRoute>
      }>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/quizzes" element={<QuizzesPage />} />
        <Route path="/quiz/:id" element={<QuizPlayPage />} />

        {/* Organizer + Admin */}
        <Route path="/organizer" element={
          <ProtectedRoute roles={['organizer', 'admin']}>
            <OrganizerPage />
          </ProtectedRoute>
        } />
        <Route path="/organizer/create" element={
          <ProtectedRoute roles={['organizer', 'admin']}>
            <QuizBuilderPage />
          </ProtectedRoute>
        } />
        <Route path="/organizer/edit/:id" element={
          <ProtectedRoute roles={['organizer', 'admin']}>
            <QuizBuilderPage />
          </ProtectedRoute>
        } />
        <Route path="/organizer/results/:id" element={
          <ProtectedRoute roles={['organizer', 'admin']}>
            <QuizResultsPage />
          </ProtectedRoute>
        } />

        {/* Admin only */}
        <Route path="/admin" element={
          <ProtectedRoute roles={['admin']}>
            <AdminPage />
          </ProtectedRoute>
        } />
      </Route>

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
