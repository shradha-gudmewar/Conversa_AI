import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './app/AuthContext'
import { ConversaLogo } from './components/brand/ConversaLogo'
import { LandingPage } from './features/landing/LandingPage'
import { ForgotPasswordPage, LoginPage, RegisterPage } from './features/auth/AuthPages'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { PracticeSelectionPage } from './features/practice/PracticeSelectionPage'
import { VoiceConversationPage } from './features/voice-conversation/VoiceConversationPage'
import { GroupDiscussionPage } from './features/group-discussion/GroupDiscussionPage'
import { GroupDiscussionTopicSelectionPage } from './features/group-discussion/GroupDiscussionTopicSelectionPage'
import { InterviewSetupPage } from './features/interview/InterviewSetupPage'
import { AnalysisOverviewPage } from './features/analysis/AnalysisOverviewPage'
import { ReportsListPage, SessionReportDetailPage } from './features/reports/ReportsPages'
import { ProgressPage } from './features/progress/ProgressPage'
import { SettingsPage } from './features/settings/SettingsPage'

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-4">
        <ConversaLogo size="lg" />
        <p className="text-sm font-medium text-secondary">Turn Your Words Into Confidence.</p>
        <div className="h-8 w-8 rounded-full border-4 border-secondary border-t-transparent animate-spin" />
      </div>
    )
  }
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Auth */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Protected Application Modules */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/practice" element={<ProtectedRoute><PracticeSelectionPage /></ProtectedRoute>} />
          <Route path="/practice/voice/:sessionId" element={<ProtectedRoute><VoiceConversationPage /></ProtectedRoute>} />
          <Route path="/practice/group-discussion" element={<ProtectedRoute><GroupDiscussionTopicSelectionPage /></ProtectedRoute>} />
          <Route path="/practice/group-discussion/:sessionId" element={<ProtectedRoute><GroupDiscussionPage /></ProtectedRoute>} />
          <Route path="/practice/interview" element={<ProtectedRoute><InterviewSetupPage /></ProtectedRoute>} />
          <Route path="/analysis" element={<ProtectedRoute><AnalysisOverviewPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><ReportsListPage /></ProtectedRoute>} />
          <Route path="/reports/:sessionId" element={<ProtectedRoute><SessionReportDetailPage /></ProtectedRoute>} />
          <Route path="/progress" element={<ProtectedRoute><ProgressPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
