import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import AppShell from "@/components/AppShell"
import GeneratePage from "@/pages/Generate"
import JobsPage from "@/pages/Jobs"
import SettingsPage from "@/pages/Settings"

export default function App() {
  return (
    <Router>
      <AppShell>
        <Routes>
          <Route path="/" element={<Navigate to="/generate" replace />} />
          <Route path="/generate" element={<GeneratePage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </AppShell>
    </Router>
  )
}
