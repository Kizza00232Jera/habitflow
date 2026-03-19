import { useState, useEffect } from 'react'
import usePersistence from './hooks/usePersistence'
import { seedIfEmpty } from './db/seed'
import { useSettingsStore } from './store/settingsStore'
import { useHabitStore } from './store/habitStore'
import TodayPage from './pages/TodayPage'
import MonthPage from './pages/MonthPage'
import WeekPage from './pages/WeekPage'
import StatsPage from './pages/StatsPage'

const TABS = [
  { id: 'today', label: 'Today', icon: TodayIcon },
  { id: 'month', label: 'Month', icon: MonthIcon },
  { id: 'week', label: 'Week', icon: WeekIcon },
  { id: 'stats', label: 'Stats', icon: StatsIcon },
]

const PAGES = {
  today: TodayPage,
  month: MonthPage,
  week: WeekPage,
  stats: StatsPage,
}

export default function App() {
  const [activeTab, setActiveTab] = useState('today')
  const [ready, setReady] = useState(false)
  usePersistence()

  useEffect(() => {
    async function init() {
      await seedIfEmpty()
      await useSettingsStore.getState().loadSettings()
      await useHabitStore.getState().loadHabits()
      setReady(true)
    }
    init()
  }, [])

  const Page = PAGES[activeTab]

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-dvh bg-bg-primary">
        <div className="text-text-secondary font-body text-sm">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-dvh bg-bg-primary">
      <main className="flex-1 overflow-y-auto pb-20">
        <Page />
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-bg-surface border-t border-border z-50">
        <div className="flex justify-around items-center h-16 px-2">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center gap-1 py-2 px-3 transition-all duration-150 ease-out ${
                  isActive ? 'text-accent' : 'text-text-tertiary'
                }`}
              >
                <Icon active={isActive} />
                <span className="text-[10px] font-body font-medium">{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

function TodayIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

function MonthIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function WeekIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  )
}

function StatsIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}
