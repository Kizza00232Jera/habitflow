import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import usePersistence from './hooks/usePersistence'
import { seedIfEmpty } from './db/seed'
import { useSettingsStore } from './store/settingsStore'
import { useHabitStore } from './store/habitStore'
import { useTaskStore } from './store/taskStore'
import { scheduleTaskReminders, refreshSubscription } from './utils/pushUtils'
import { toDateString } from './utils/dateUtils'
import TodayPage from './pages/TodayPage'
import PlannerPage from './pages/PlannerPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'
import HabitForm from './components/habits/HabitForm'
import HabitExtendSheet from './components/habits/HabitExtendSheet'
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

const ACCENT_THEMES = {
  orange: { accent: '#F97316', accentWarm: '#FB923C', borderActive: '#F97316' },
  pink:   { accent: '#ECCBC9', accentWarm: '#E8B4B1', borderActive: '#ECCBC9' },
}

export default function App() {
  const [activeTab, setActiveTab] = useState('today')
  const [ready, setReady] = useState(false)
  const [showWelcome, setShowWelcome] = useState(false)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [extendHabit, setExtendHabit] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  usePersistence()

  const accentColor = useSettingsStore((s) => s.settings.accentColor || 'orange')

  // Apply accent color CSS variables
  useEffect(() => {
    const theme = ACCENT_THEMES[accentColor] || ACCENT_THEMES.orange
    const root = document.documentElement
    root.style.setProperty('--color-accent', theme.accent)
    root.style.setProperty('--color-accent-warm', theme.accentWarm)
    root.style.setProperty('--color-border-active', theme.borderActive)
  }, [accentColor])

  useEffect(() => {
    async function init() {
      const { db } = await import('./db/habitflowDB')
      const existingSettings = await db.appSettings.get('settings')
      if (!existingSettings?.seeded) {
        setShowWelcome(true)
        setReady(true)
        return
      }
      await useSettingsStore.getState().loadSettings()
      await useHabitStore.getState().loadHabits()
      setReady(true)

      const allHabits = useHabitStore.getState().habits

      // Check for habits about to end (once per day)
      const today = toDateString(new Date())
      const lastChecked = localStorage.getItem('habitExtendCheckedDate')
      if (lastChecked !== today) {
        localStorage.setItem('habitExtendCheckedDate', today)
        const soonEnding = allHabits.find((h) => {
          if (h.archivedAt || !h.endDate) return false
          const daysLeft = Math.ceil((new Date(h.endDate) - new Date()) / (1000 * 60 * 60 * 24))
          return daysLeft >= 0 && daysLeft <= 3
        })
        if (soonEnding) setExtendHabit(soonEnding)
      }

      // Refresh push subscription on server (non-blocking)
      const loadedSettings = useSettingsStore.getState().settings
      if (loadedSettings.pushEnabled) {
        refreshSubscription({
          morningEnabled: loadedSettings.morningEnabled,
          eveningEnabled: loadedSettings.eveningEnabled,
          habits: allHabits,
        })
      }
    }
    init()
  }, [])

  const Page = PAGES[activeTab]

  async function handleAddHabit(data) {
    await useHabitStore.getState().addHabit(data)
    setRefreshKey((k) => k + 1)
  }

  async function handleExtendHabit({ endDate, repeatDays }) {
    if (!extendHabit) return
    await useHabitStore.getState().updateHabit(extendHabit.id, {
      endDate,
      repeatDays,
    })
    setExtendHabit(null)
    setRefreshKey((k) => k + 1)
  }

  async function handleAddTasks({ text, dates, reminders = [], startTime = null, endTime = null }) {
    const today = toDateString(new Date())
    for (const date of dates) {
      const taskId = await useTaskStore.getState().addTask({ text, date, reminders, startTime, endTime })
      if (reminders.length > 0 && date && date > today) {
        scheduleTaskReminders({ taskId, taskText: text, taskDate: date, startTime, reminders })
      }
    }
    setRefreshKey((k) => k + 1)
  }

  async function handleWelcomeComplete(name, withSampleData) {
    if (withSampleData) {
      await seedIfEmpty()
      // Update the seeded name to the user's name
      const { db } = await import('./db/habitflowDB')
      await db.appSettings.update('settings', { userName: name })
    } else {
      // Start blank — just create settings, no habits/tasks
      const { db } = await import('./db/habitflowDB')
      await db.appSettings.put({
        id: 'settings',
        userName: name,
        weekStartsOn: 1,
        morningNotificationTime: '08:00',
        eveningNotificationTime: '21:00',
        morningEnabled: false,
        eveningEnabled: false,
        emailSummaryEnabled: false,
        emailAddress: null,
        lastEmailSentWeek: null,
        lastExportDate: null,
        theme: 'dark',
        accentColor: 'orange',
        seeded: true,
      })
    }
    await useSettingsStore.getState().loadSettings()
    await useHabitStore.getState().loadHabits()
    setShowWelcome(false)
  }

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-dvh bg-bg-primary">
        <div className="text-text-secondary font-body text-sm">Loading...</div>
      </div>
    )
  }

  if (showWelcome) {
    return <WelcomeScreen onComplete={handleWelcomeComplete} />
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
      <HabitExtendSheet
        habit={extendHabit}
        open={!!extendHabit}
        onClose={() => setExtendHabit(null)}
        onExtend={handleExtendHabit}
        onLetEnd={() => setExtendHabit(null)}
      />
    </div>
  )
}

function WelcomeScreen({ onComplete }) {
  const [name, setName] = useState('')

  return (
    <div className="flex flex-col items-center justify-center min-h-dvh bg-bg-primary px-8">
      <div className="w-full max-w-sm">
        {/* Logo / Title */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-accent/20">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 11 12 14 22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-bold text-text-primary">HabitFlow</h1>
          <p className="text-text-secondary text-sm font-body mt-2">Track habits. Plan tasks. Stay consistent.</p>
        </div>

        {/* Name input */}
        <div className="mb-8">
          <label className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary block mb-2">
            What's your name?
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            autoFocus
            className="w-full bg-bg-elevated rounded-xl px-4 py-3.5 text-sm font-body text-text-primary placeholder-text-tertiary outline-none border border-border focus:border-accent transition-colors duration-150"
          />
        </div>

        {/* Start options */}
        <div className="space-y-3">
          <button
            onClick={() => name.trim() && onComplete(name.trim(), false)}
            disabled={!name.trim()}
            className="w-full bg-accent text-white font-body font-semibold text-sm py-3.5 rounded-xl active:scale-[0.98] transition-all duration-100 disabled:opacity-40"
          >
            Start fresh
          </button>
          <button
            onClick={() => name.trim() && onComplete(name.trim(), true)}
            disabled={!name.trim()}
            className="w-full bg-bg-elevated text-text-primary font-body font-medium text-sm py-3.5 rounded-xl border border-border active:scale-[0.98] transition-all duration-100 disabled:opacity-40"
          >
            Start with sample data
          </button>
          <p className="text-[10px] font-body text-text-tertiary text-center">
            Sample data includes example habits and tasks so you can explore the app
          </p>
        </div>
      </div>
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
