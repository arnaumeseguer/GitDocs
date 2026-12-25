import { Outlet } from 'react-router'
import type { HistoryItem } from '../lib/history'
import LanguageSelect from './LanguageSelect'
import Sidebar from './Sidebar'

export default function Layout({ history }: { history: HistoryItem[] }) {
  return (
    <div className="shell">
      <Sidebar history={history} />
      <div className="content">
        <header className="topbar">
          <LanguageSelect className="language-select" />
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
