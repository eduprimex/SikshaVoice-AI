import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { InstallAppModal } from './components/pwa/InstallAppModal';
import { AuthProvider } from './contexts/AuthContext';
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
import { PrivacySecurityPage } from './pages/public/PrivacySecurityPage';
import { StudentsPage } from './pages/public/StudentsPage';
import { TeachersPage } from './pages/public/TeachersPage';
import { TryAssistantPage } from './pages/public/TryAssistantPage';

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

              {/* Workspace (Direct Access Without Login) */}
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/teacher-studio" element={<TeacherStudioPage />} />
              <Route path="/profile" element={<ProfileSettingsPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </NetworkProvider>
    </ThemeProvider>
  );
}

export default App;
