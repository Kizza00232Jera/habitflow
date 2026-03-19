import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import usePersistence from './hooks/usePersistence'
import { seedIfEmpty } from './db/seed'
import { useSettingsStore } from './store/settingsStore'
import { useHabitStore } from './store/habitStore'
import { useTaskStore } from './store/taskStore'
import TodayPage from './pages/TodayPage'
import PlannerPage from './pages/PlannerPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'
import HabitForm from './components/habits/HabitForm'
import TaskForm from './components/tasks/TaskForm'

const LEFT_TABS = [
  { id: 'today', label: 'Today', icon: TodayIcon },
  { id: 'planner', label: 'Planner', icon: PlannerIcon },
]

const RIGHT_TABS = [
  { id: 'stats', label: 'Stats', icon: StatsIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

const PAGES = {
  today: TodayPage,
  planner: PlannerPage,
  stats: StatsPage,
  settings: SettingsPage,
}

export default function App() {
  const [activeTab, setActiveTab] = useState('today')
  const [ready, setReady] = useState(false)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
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

  async function handleAddHabit(data) {
    await useHabitStore.getState().addHabit(data)
    setRefreshKey((k) => k + 1)
  }

  async function handleAddTasks({ text, dates }) {
    for (const date of dates) {
      await useTaskStore.getState().addTask({ text, date })
    }
    setRefreshKey((k) => k + 1)
  }

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-dvh bg-bg-primary">
        <div className="text-text-secondary font-body text-sm">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-dvh bg-bg-primary">
      <main className="flex-1 overflow-y-auto relative">
        <Page refreshKey={refreshKey} />
      </main>

      {/* Nav bar with center FAB */}
      <nav className="shrink-0 bg-bg-surface border-t border-border relative">
        <div className="flex items-center h-16 px-2">
          {/* Left tabs */}
          {LEFT_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex flex-col items-center gap-1 py-2 transition-all duration-150 ease-out ${
                activeTab === id ? 'text-accent' : 'text-text-tertiary'
              }`}
            >
              <Icon active={activeTab === id} />
              <span className="text-[10px] font-body font-medium">{label}</span>
            </button>
          ))}

          {/* Center FAB */}
          <div className="flex-1 flex justify-center">
            <button
              onClick={() => setShowAddMenu(!showAddMenu)}
              className={`w-14 h-14 -mt-8 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/25 active:scale-95 transition-all duration-150 ${
                showAddMenu ? 'rotate-45' : ''
              }`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>

          {/* Right tabs */}
          {RIGHT_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex flex-col items-center gap-1 py-2 transition-all duration-150 ease-out ${
                activeTab === id ? 'text-accent' : 'text-text-tertiary'
              }`}
            >
              <Icon active={activeTab === id} />
              <span className="text-[10px] font-body font-medium">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Add menu (portal) */}
      {showAddMenu && createPortal(
        <div className="fixed inset-0" onClick={() => setShowAddMenu(false)}>
          <div
            className="absolute bottom-20 left-1/2 -translate-x-1/2 flex flex-col gap-2 items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                setShowAddMenu(false)
                setShowHabitForm(true)
              }}
              className="flex items-center gap-2 bg-bg-surface border border-border rounded-xl px-5 py-3 shadow-lg active:scale-95 transition-transform duration-100"
            >
              <span className="text-sm">🎯</span>
              <span className="text-xs font-body font-medium text-text-primary">Add Habit</span>
            </button>
            <button
              onClick={() => {
                setShowAddMenu(false)
                setShowTaskForm(true)
              }}
              className="flex items-center gap-2 bg-bg-surface border border-border rounded-xl px-5 py-3 shadow-lg active:scale-95 transition-transform duration-100"
            >
              <span className="text-sm">📝</span>
              <span className="text-xs font-body font-medium text-text-primary">Add Task</span>
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Global forms */}
      <HabitForm
        open={showHabitForm}
        onClose={() => setShowHabitForm(false)}
        onSubmit={handleAddHabit}
      />
      <TaskForm
        open={showTaskForm}
        onClose={() => setShowTaskForm(false)}
        onSubmit={handleAddTasks}
      />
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

function PlannerIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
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

function SettingsIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}
