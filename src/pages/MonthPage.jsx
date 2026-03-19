import { useEffect, useState, useMemo } from 'react'
import { useHabitStore } from '../store/habitStore'
import { useSettingsStore } from '../store/settingsStore'
import {
  getCurrentMonth,
  getDaysInMonth,
  toMonthDisplay,
  nextMonth,
  prevMonth,
} from '../utils/dateUtils'
import { getHabitMonthStats } from '../utils/statsUtils'
import MonthGrid from '../components/habits/MonthGrid'
import HabitForm from '../components/habits/HabitForm'

export default function MonthPage() {
  const [month, setMonth] = useState(getCurrentMonth())
  const [showForm, setShowForm] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const habits = useHabitStore((s) => s.habits)
  const completions = useHabitStore((s) => s.completions)
  const isCompleted = useHabitStore((s) => s.isCompleted)
  const toggleCompletion = useHabitStore((s) => s.toggleCompletion)
  const addHabit = useHabitStore((s) => s.addHabit)
  const archiveHabit = useHabitStore((s) => s.archiveHabit)
  const restoreHabit = useHabitStore((s) => s.restoreHabit)
  const loadCompletions = useHabitStore((s) => s.loadCompletions)
  const weekStartsOn = useSettingsStore((s) => s.settings.weekStartsOn)

  const days = useMemo(() => getDaysInMonth(month), [month])
  const activeHabits = habits.filter((h) => !h.archivedAt)
  const archivedHabits = habits.filter((h) => h.archivedAt)

  useEffect(() => {
    loadCompletions(month)
  }, [month])

  // Overall month stats
  const overallPct = useMemo(() => {
    if (activeHabits.length === 0) return 0
    const stats = activeHabits.map((h) => getHabitMonthStats(h, completions, month))
    const totalCompleted = stats.reduce((sum, s) => sum + s.completed, 0)
    const totalDays = stats.reduce((sum, s) => sum + s.activeDays, 0)
    return totalDays > 0 ? Math.round((totalCompleted / totalDays) * 100) : 0
  }, [activeHabits, completions, month])

  async function handleAddHabit(data) {
    await addHabit(data)
  }

  return (
    <div className="flex-1">
      <div className="p-5">
        {/* Header with month navigation */}
        <div className="flex items-center justify-between mb-1">
          <button
            onClick={() => setMonth(prevMonth(month))}
            className="text-text-tertiary p-2 active:scale-95 transition-transform duration-100"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="font-display text-xl font-bold text-text-primary">
            {toMonthDisplay(month)}
          </h1>
          <button
            onClick={() => setMonth(nextMonth(month))}
            className="text-text-tertiary p-2 active:scale-95 transition-transform duration-100"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </button>
        </div>

        {/* Summary line */}
        <p className="text-center text-text-secondary text-xs font-body mb-4">
          {activeHabits.length} habit{activeHabits.length !== 1 ? 's' : ''} · {overallPct}% this month
        </p>

        {/* Month Grid */}
        {activeHabits.length > 0 ? (
          <MonthGrid
            habits={activeHabits}
            days={days}
            isCompleted={isCompleted}
            onToggle={toggleCompletion}
            weekStartsOn={weekStartsOn}
          />
        ) : (
          <div className="py-12 text-center">
            <p className="text-text-tertiary text-sm font-body italic">
              No habits yet. Tap + to add one.
            </p>
          </div>
        )}

        {/* Archived habits */}
        {archivedHabits.length > 0 && (
          <div className="mt-6">
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="flex items-center gap-2 text-text-tertiary text-xs font-body"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className={`transition-transform duration-150 ${showArchived ? 'rotate-90' : ''}`}
              >
                <polyline points="9 6 15 12 9 18" />
              </svg>
              Archived ({archivedHabits.length})
            </button>

            {showArchived && (
              <div className="mt-3 space-y-2">
                {archivedHabits.map((habit) => {
                  const stats = getHabitMonthStats(habit, completions, month)
                  return (
                    <div
                      key={habit.id}
                      className="flex items-center justify-between bg-bg-elevated/50 rounded-lg px-4 py-3 opacity-60"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{habit.emoji}</span>
                        <span className="text-xs font-body text-text-secondary">{habit.name}</span>
                        <span className="text-[10px] font-mono text-text-tertiary">
                          {stats.completed}/{stats.activeDays}
                        </span>
                      </div>
                      <button
                        onClick={() => restoreHabit(habit.id)}
                        className="text-[10px] font-body text-accent px-2 py-1 rounded active:scale-95 transition-transform duration-100"
                      >
                        Restore
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* FAB — Add Habit */}
      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-20 right-4 w-14 h-14 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/25 active:scale-95 transition-transform duration-100 z-30"
        style={{ right: 'max(1rem, calc((100vw - 430px) / 2 + 1rem))' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* Habit Form */}
      <HabitForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleAddHabit}
      />
    </div>
  )
}
