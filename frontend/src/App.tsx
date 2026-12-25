import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import NewReadmePage from './pages/NewReadmePage'
import SavedPage from './pages/SavedPage'
import SettingsPage from './pages/SettingsPage'
import TemplatesPage from './pages/TemplatesPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<NewReadmePage />} />
        <Route path="saved" element={<SavedPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
