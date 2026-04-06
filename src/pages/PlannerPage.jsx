import { useEffect, useState, useMemo, useCallback } from 'react'
import { useHabitStore } from '../store/habitStore'
import { useTaskStore } from '../store/taskStore'
import { useSettingsStore } from '../store/settingsStore'
import {
  getCurrentMonth,
  getDaysInMonth,
  toMonthDisplay,
  toDateString,
  nextMonth,
  prevMonth,
  isToday as checkIsToday,
} from '../utils/dateUtils'
import { getDay } from 'date-fns'
import { getHabitMonthStats } from '../utils/statsUtils'
import { db } from '../db/habitflowDB'
import MonthGrid from '../components/habits/MonthGrid'
import HabitForm from '../components/habits/HabitForm'
import HabitActionSheet from '../components/habits/HabitActionSheet'
import WeekTaskList from '../components/tasks/WeekTaskList'
import MoveTaskSheet from '../components/tasks/MoveTaskSheet'
import TaskActionSheet from '../components/tasks/TaskActionSheet'
import Backlog from '../components/tasks/Backlog'

export default function PlannerPage({ refreshKey }) {
  const [month, setMonth] = useState(getCurrentMonth())
  const [plannerTab, setPlannerTab] = useState('habits') // 'habits' or 'tasks'
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [editHabit, setEditHabit] = useState(null)
  const [showArchived, setShowArchived] = useState(false)
  const [showBacklog, setShowBacklog] = useState(false)
  const [activeWeekDays, setActiveWeekDays] = useState([])
  const [weekTasks, setWeekTasks] = useState([])
  const [moveTask, setMoveTask] = useState(null)
  const [moveMode, setMoveMode] = useState('move')
  const [actionTask, setActionTask] = useState(null)
  const [actionHabit, setActionHabit] = useState(null)
  const [unscheduledCount, setUnscheduledCount] = useState(0)

  const habits = useHabitStore((s) => s.habits)
  const completions = useHabitStore((s) => s.completions)
  const isCompleted = useHabitStore((s) => s.isCompleted)
  const toggleCompletion = useHabitStore((s) => s.toggleCompletion)
  const updateHabit = useHabitStore((s) => s.updateHabit)
  const archiveHabit = useHabitStore((s) => s.archiveHabit)
  const deleteHabit = useHabitStore((s) => s.deleteHabit)
  const restoreHabit = useHabitStore((s) => s.restoreHabit)
  const loadCompletions = useHabitStore((s) => s.loadCompletions)
  const weekStartsOn = useSettingsStore((s) => s.settings.weekStartsOn)

  const days = useMemo(() => getDaysInMonth(month), [month])

  // For the viewed month: hide habits that ended before the month started,
  // sort habits that ended during the month to the bottom
  const monthStart = month + '-01'
  const monthEnd = useMemo(() => {
    const d = getDaysInMonth(month)
    return d.length > 0 ? toDateString(d[d.length - 1]) : month + '-31'
  }, [month])

  const activeHabits = useMemo(() => {
    const nonArchived = habits.filter((h) => !h.archivedAt)
    // Hide habits whose endDate is before this month
    const visible = nonArchived.filter((h) => !h.endDate || h.endDate >= monthStart)
    // Sort: habits that end during this month go to the bottom
    return visible.sort((a, b) => {
      const aEnded = a.endDate && a.endDate <= monthEnd
      const bEnded = b.endDate && b.endDate <= monthEnd
      if (aEnded && !bEnded) return 1
      if (!aEnded && bEnded) return -1
      return 0
    })
  }, [habits, month, monthStart, monthEnd])

  const archivedHabits = habits.filter((h) => h.archivedAt)

  // Compute weeks for task view navigation
  const weeks = useMemo(() => {
    const grouped = []
    let currentWeek = []
    let weekNum = 1
    days.forEach((day, i) => {
      currentWeek.push(day)
      const dayOfWeek = getDay(day)
      const isLastDayOfWeek = dayOfWeek === (weekStartsOn === 1 ? 0 : 6)
      if (isLastDayOfWeek || i === days.length - 1) {
        grouped.push({ num: weekNum, days: currentWeek })
        currentWeek = []
        weekNum++
      }
    })
    return grouped
  }, [days, weekStartsOn])

  const [taskWeekIndex, setTaskWeekIndex] = useState(() => {
    const idx = weeks.findIndex((w) => w.days.some((d) => checkIsToday(d)))
    return idx >= 0 ? idx : 0
  })

  useEffect(() => {
    loadCompletions(month)
    loadUnscheduledCount()
  }, [month, refreshKey])

  // Reload tasks when habit week changes or task week changes
  useEffect(() => {
    if (activeWeekDays.length > 0) loadWeekTasks()
  }, [activeWeekDays, refreshKey])

  // Also load tasks for the task view's week
  const taskWeekDays = weeks[taskWeekIndex]?.days || []
  useEffect(() => {
    if (plannerTab === 'tasks' && taskWeekDays.length > 0) {
      const dateStrs = taskWeekDays.map(toDateString)
      db.tasks.where('date').anyOf(dateStrs).toArray().then((t) => {
        setWeekTasks(t)
        loadUnscheduledCount()
      })
    }
  }, [taskWeekIndex, plannerTab, refreshKey])

  async function loadWeekTasks() {
    const dateStrs = activeWeekDays.map(toDateString)
    const tasks = await db.tasks.where('date').anyOf(dateStrs).toArray()
    setWeekTasks(tasks)
    loadUnscheduledCount()
  }

  async function loadUnscheduledCount() {
    const count = await db.tasks.where('date').equals('').count()
    setUnscheduledCount(count)
  }

  const handleWeekChange = useCallback((weekDays) => {
    setActiveWeekDays(weekDays)
  }, [])

  const overallPct = useMemo(() => {
    if (activeHabits.length === 0) return 0
    const stats = activeHabits.map((h) => getHabitMonthStats(h, completions, month))
    const totalCompleted = stats.reduce((sum, s) => sum + s.completed, 0)
    const totalDays = stats.reduce((sum, s) => sum + s.activeDays, 0)
    return totalDays > 0 ? Math.round((totalCompleted / totalDays) * 100) : 0
  }, [activeHabits, completions, month])

  async function handleEditHabitSubmit(data) {
    if (editHabit) {
      await updateHabit(editHabit.id, data)
      setEditHabit(null)
    }
  }

  function handleEditHabit(habit) {
    setEditHabit(habit)
    setShowHabitForm(true)
  }

  async function handleArchiveHabit(id) {
    await archiveHabit(id)
  }

  async function handleDeleteHabit(id) {
    await deleteHabit(id)
  }

  async function handleQuickAddTask(dateStr, text) {
    await useTaskStore.getState().addTask({ text, date: dateStr })
    await loadWeekTasks()
    // Also reload task week view
    const dateStrs = taskWeekDays.map(toDateString)
    const t = await db.tasks.where('date').anyOf(dateStrs).toArray()
    setWeekTasks(t)
  }

  async function handleToggleTask(taskId) {
    await useTaskStore.getState().toggleTask(taskId)
    await loadWeekTasks()
  }

  async function handleDeleteTask(taskId) {
    await useTaskStore.getState().deleteTask(taskId)
    await loadWeekTasks()
  }

  async function handleBacklogTask(taskId) {
    await useTaskStore.getState().sendToBacklog(taskId)
    await loadWeekTasks()
  }

  async function handleConfirmMove(taskId, newDate) {
    await useTaskStore.getState().moveTask(taskId, newDate)
    await loadWeekTasks()
  }

  async function handleCopyTask(taskId, targetDate) {
    await useTaskStore.getState().copyTask(taskId, targetDate)
    await loadWeekTasks()
  }

  async function handleRestoreFromBacklog(taskId) {
    const todayStr = toDateString(new Date())
    await useTaskStore.getState().restoreFromBacklog(taskId, todayStr)
    await loadWeekTasks()
  }

  return (
    <div className="flex-1">
      <div className="p-5">
        {/* Habits / Tasks toggle */}
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setPlannerTab('habits')}
            className={`flex-1 py-2 rounded-lg text-xs font-body font-semibold transition-all duration-150 ${
              plannerTab === 'habits'
                ? 'bg-accent text-white'
                : 'bg-bg-elevated text-text-secondary'
            }`}
          >
            Habits
          </button>
          <button
            onClick={() => setPlannerTab('tasks')}
            className={`flex-1 py-2 rounded-lg text-xs font-body font-semibold transition-all duration-150 ${
              plannerTab === 'tasks'
                ? 'bg-accent text-white'
                : 'bg-bg-elevated text-text-secondary'
            }`}
          >
            Tasks
          </button>
        </div>

        {/* Month header */}
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => setMonth(prevMonth(month))}
            className="text-text-tertiary p-2 active:scale-95 transition-transform duration-100"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="font-display text-lg font-bold text-text-primary">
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

        {/* === HABITS VIEW === */}
        {plannerTab === 'habits' && (
          <>
            {activeHabits.length > 0 ? (
              <MonthGrid
                habits={activeHabits}
                days={days}
                isCompleted={isCompleted}
                onToggle={toggleCompletion}
                weekStartsOn={weekStartsOn}
                onWeekChange={handleWeekChange}
                onShowHabitActions={setActionHabit}
              />
            ) : (
              <div className="py-8 text-center">
                <p className="text-text-tertiary text-sm font-body italic">
                  No habits yet. Tap + to add one.
                </p>
              </div>
            )}

            {/* Archived */}
            {archivedHabits.length > 0 && (
              <div className="mt-6">
                <button
                  onClick={() => setShowArchived(!showArchived)}
                  className="flex items-center gap-2 text-text-tertiary text-xs font-body"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    className={`transition-transform duration-150 ${showArchived ? 'rotate-90' : ''}`}>
                    <polyline points="9 6 15 12 9 18" />
                  </svg>
                  Archived ({archivedHabits.length})
                </button>

                {showArchived && (
                  <div className="mt-3 space-y-2">
                    {archivedHabits.map((habit) => {
                      const stats = getHabitMonthStats(habit, completions, month)
                      return (
                        <div key={habit.id} className="flex items-center justify-between bg-bg-elevated/50 rounded-lg px-4 py-3 opacity-60">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{habit.emoji}</span>
                            <span className="text-xs font-body text-text-secondary">{habit.name}</span>
                            <span className="text-[10px] font-mono text-text-tertiary">{stats.completed}/{stats.activeDays}</span>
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

          </>
        )}

        {/* === TASKS VIEW === */}
        {plannerTab === 'tasks' && (
          <>
            {/* Week navigation */}
            <div className="flex items-center justify-center gap-3 mb-3">
              <button
                onClick={() => setTaskWeekIndex(Math.max(0, taskWeekIndex - 1))}
                disabled={taskWeekIndex === 0}
                className="text-text-tertiary disabled:opacity-20 p-1.5 active:scale-95 transition-all duration-100"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <span className="text-xs font-body font-medium text-text-secondary min-w-[100px] text-center">
                Week {weeks[taskWeekIndex]?.num || 1} of {weeks.length}
              </span>
              <button
                onClick={() => setTaskWeekIndex(Math.min(weeks.length - 1, taskWeekIndex + 1))}
                disabled={taskWeekIndex === weeks.length - 1}
                className="text-text-tertiary disabled:opacity-20 p-1.5 active:scale-95 transition-all duration-100"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polyline points="9 6 15 12 9 18" />
                </svg>
              </button>
            </div>

            <div className="flex items-center justify-end mb-3">
              <button
                onClick={() => setShowBacklog(true)}
                className="text-[10px] font-body text-accent bg-accent/10 px-2 py-1 rounded-lg active:scale-95 transition-transform duration-100"
              >
                Unscheduled{unscheduledCount > 0 ? ` (${unscheduledCount})` : ''}
              </button>
            </div>

            {taskWeekDays.length > 0 && (
              <WeekTaskList
                weekDays={taskWeekDays}
                tasks={weekTasks}
                onToggle={handleToggleTask}
                onShowActions={setActionTask}
                onQuickAdd={handleQuickAddTask}
              />
            )}
          </>
        )}
      </div>

      {/* Sheets */}
      <HabitForm
        open={showHabitForm}
        onClose={() => { setShowHabitForm(false); setEditHabit(null) }}
        onSubmit={handleEditHabitSubmit}
        editHabit={editHabit}
      />
      <HabitActionSheet
        open={!!actionHabit}
        onClose={() => setActionHabit(null)}
        habit={actionHabit}
        onEdit={handleEditHabit}
        onArchive={handleArchiveHabit}
        onDelete={handleDeleteHabit}
      />
      <MoveTaskSheet
        open={!!moveTask}
        onClose={() => setMoveTask(null)}
        task={moveTask}
        initialMode={moveMode}
        onMove={handleConfirmMove}
        onCopy={handleCopyTask}
      />
      <TaskActionSheet
        open={!!actionTask}
        onClose={() => setActionTask(null)}
        task={actionTask}
        onToggle={handleToggleTask}
        onMove={(task) => { setMoveTask(task); setMoveMode('move'); setActionTask(null) }}
        onCopy={(task) => { setMoveTask(task); setMoveMode('copy'); setActionTask(null) }}
        onUnschedule={async (id) => { await handleBacklogTask(id); setActionTask(null) }}
        onDelete={async (id) => { await handleDeleteTask(id); setActionTask(null) }}
      />
      <Backlog
        open={showBacklog}
        onClose={() => setShowBacklog(false)}
        onRestore={handleRestoreFromBacklog}
      />
    </div>
  )
}
