import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { InstallAppModal } from './components/pwa/InstallAppModal';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NetworkProvider } from './contexts/NetworkContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AssistantPage } from './pages/app/AssistantPage';
import { DashboardPage } from './pages/app/DashboardPage';
import { HistoryPage } from './pages/app/HistoryPage';
import { ProfileSettingsPage } from './pages/app/ProfileSettingsPage';
import { SavedPage } from './pages/app/SavedPage';
import { TeacherStudioPage } from './pages/app/TeacherStudioPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { HomePage } from './pages/public/HomePage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { LoginPage } from './pages/public/LoginPage';
import { PrivacySecurityPage } from './pages/public/PrivacySecurityPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { StudentsPage } from './pages/public/StudentsPage';
import { TeachersPage } from './pages/public/TeachersPage';
import { TryAssistantPage } from './pages/public/TryAssistantPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600 dark:bg-[#060D1F] dark:text-slate-300">
        Loading SikshaVoice AI...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function PublicAuthRedirect({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <ThemeProvider>
      <NetworkProvider>
        <AuthProvider>
          <BrowserRouter>
            <InstallAppModal />
            <Routes>
              {/* Public Website */}
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/students" element={<StudentsPage />} />
              <Route path="/teachers" element={<TeachersPage />} />
              <Route path="/privacy" element={<PrivacySecurityPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/try" element={<TryAssistantPage />} />

              {/* Auth */}
              <Route
                path="/login"
                element={
                  <PublicAuthRedirect>
                    <LoginPage />
                  </PublicAuthRedirect>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicAuthRedirect>
                    <RegisterPage />
                  </PublicAuthRedirect>
                }
              />
              <Route path="/forgot-password" element={<Navigate to="/login" replace />} />

              {/* Authenticated App Workspace */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assistant"
                element={
                  <ProtectedRoute>
                    <AssistantPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <HistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/saved"
                element={
                  <ProtectedRoute>
                    <SavedPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher-studio"
                element={
                  <ProtectedRoute>
                    <TeacherStudioPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfileSettingsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </NetworkProvider>
    </ThemeProvider>
  );
}

export default App;
