import { useEffect, useState, useRef } from 'react'
import { useHabitStore } from '../store/habitStore'
import { useTaskStore } from '../store/taskStore'
import { useSettingsStore } from '../store/settingsStore'
import { db } from '../db/habitflowDB'
import { getToday, getGreeting, getCurrentMonth } from '../utils/dateUtils'
import { format } from 'date-fns'
import HabitCheckbox from '../components/ui/HabitCheckbox'
import TaskItem from '../components/ui/TaskItem'
import ProgressBar from '../components/ui/ProgressBar'
import EmptyState from '../components/ui/EmptyState'
import HabitForm from '../components/habits/HabitForm'
import TaskForm from '../components/tasks/TaskForm'
import TaskActionSheet from '../components/tasks/TaskActionSheet'
import MoveTaskSheet from '../components/tasks/MoveTaskSheet'
import HabitActionSheet from '../components/habits/HabitActionSheet'

export default function TodayPage() {
  const today = getToday()
  const settings = useSettingsStore((s) => s.settings)
  const habits = useHabitStore((s) => s.habits)
  const completions = useHabitStore((s) => s.completions)
  const toggleCompletion = useHabitStore((s) => s.toggleCompletion)
  const isCompleted = useHabitStore((s) => s.isCompleted)
  const loadCompletions = useHabitStore((s) => s.loadCompletions)
  const addHabit = useHabitStore((s) => s.addHabit)
  const updateHabit = useHabitStore((s) => s.updateHabit)
  const archiveHabit = useHabitStore((s) => s.archiveHabit)
  const deleteHabit = useHabitStore((s) => s.deleteHabit)
  const skipDate = useHabitStore((s) => s.skipDate)
  const unskipDate = useHabitStore((s) => s.unskipDate)
  const updateSettings = useSettingsStore((s) => s.updateSettings)

  const [tasks, setTasks] = useState([])
  const [newTaskText, setNewTaskText] = useState('')
  const [addingTask, setAddingTask] = useState(false)
  const [showFabMenu, setShowFabMenu] = useState(false)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [editHabit, setEditHabit] = useState(null)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [actionTask, setActionTask] = useState(null)
  const [actionHabit, setActionHabit] = useState(null)
  const [moveTask, setMoveTask] = useState(null)
  const [moveMode, setMoveMode] = useState('move')
  const [showExportBanner, setShowExportBanner] = useState(false)
  const inputRef = useRef(null)

  const todayHabits = habits.filter((h) => {
    if (h.archivedAt) return false
    if (h.endDate && h.endDate < today) return false
    if (h.createdAt && h.createdAt > today) return false
    const dayOfWeek = new Date().getDay()
    const repeatDays = h.repeatDays || [0, 1, 2, 3, 4, 5, 6]
    if (!repeatDays.includes(dayOfWeek)) return false
    return true
  })
  const activeHabits = todayHabits.filter((h) => !(h.skippedDates || []).includes(today))
  const skippedHabits = todayHabits.filter((h) => (h.skippedDates || []).includes(today))

  useEffect(() => {
    loadCompletions(getCurrentMonth())
    loadTasks()
    checkExportReminder()
  }, [])

  async function checkExportReminder() {
    const s = await db.appSettings.get('settings')
    if (!s?.lastExportDate) {
      setShowExportBanner(true)
      return
    }
    const last = new Date(s.lastExportDate)
    const daysSince = Math.floor((new Date() - last) / (1000 * 60 * 60 * 24))
    if (daysSince >= 30) setShowExportBanner(true)
  }

  async function handleBannerExport() {
    const data = {
      habits: await db.habits.toArray(),
      habitCompletions: await db.habitCompletions.toArray(),
      tasks: await db.tasks.toArray(),
      movementLog: await db.movementLog.toArray(),
      appSettings: await db.appSettings.toArray(),
      exportedAt: new Date().toISOString(),
    }
    const dateStr = new Date().toISOString().split('T')[0]
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `habitflow-backup-${dateStr}.json`
    a.click()
    URL.revokeObjectURL(url)
    await updateSettings({ lastExportDate: dateStr })
    setShowExportBanner(false)
  }

  async function loadTasks() {
    const allTasks = await useTaskStore.getState().loadAllTasks()
    setTasks(allTasks.filter((t) => t.date === today))
  }

  const habitsDone = activeHabits.filter((h) => isCompleted(h.id, today)).length
  const tasksDone = tasks.filter((t) => t.done).length
  const totalItems = activeHabits.length + tasks.length
  const completedItems = habitsDone + tasksDone
  const progressPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0

  async function handleToggleHabit(habitId) {
    await toggleCompletion(habitId, today)
  }

  async function handleToggleTask(taskId) {
    await useTaskStore.getState().toggleTask(taskId)
    await loadTasks()
  }

  async function handleDeleteTask(taskId) {
    await useTaskStore.getState().deleteTask(taskId)
    await loadTasks()
  }

  async function handleBacklogTask(taskId) {
    await useTaskStore.getState().sendToBacklog(taskId)
    await loadTasks()
  }

  async function handleAddTask(e) {
    e.preventDefault()
    const text = newTaskText.trim()
    if (!text) return
    await useTaskStore.getState().addTask({ text, date: today })
    setNewTaskText('')
    setAddingTask(false)
    await loadTasks()
  }

  async function handleMoveTask(taskId, newDate) {
    await useTaskStore.getState().moveTask(taskId, newDate)
    await loadTasks()
  }

  async function handleCopyTask(taskId, targetDate) {
    await useTaskStore.getState().copyTask(taskId, targetDate)
    await loadTasks()
  }

  async function handleAddTasks({ text, dates }) {
    for (const date of dates) {
      await useTaskStore.getState().addTask({ text, date })
    }
    await loadTasks()
  }

  async function handleAddHabit(data) {
    if (editHabit) {
      await updateHabit(editHabit.id, data)
      setEditHabit(null)
    } else {
      await addHabit(data)
    }
  }

  function handleEditHabit(habit) {
    setEditHabit(habit)
    setShowHabitForm(true)
  }

  async function handleSkipToday(habit, isAlreadySkipped) {
    if (isAlreadySkipped) {
      await unskipDate(habit.id, today)
    } else {
      await skipDate(habit.id, today)
    }
  }

  function startAddTask() {
    setAddingTask(true)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  return (
    <div className="flex-1">
      {/* Top progress bar */}
      <ProgressBar percentage={progressPct} height={3} />

      {/* Export reminder banner */}
      {showExportBanner && (
        <div className="mx-5 mt-3 bg-accent/10 border border-accent/20 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-[11px] font-body text-text-secondary flex-1">
            Back up your data — it's been a while since your last export.
          </p>
          <div className="flex gap-1.5 shrink-0">
            <button
              onClick={handleBannerExport}
              className="text-[10px] font-body font-medium text-accent bg-accent/15 px-2.5 py-1 rounded-lg"
            >
              Export
            </button>
            <button
              onClick={() => setShowExportBanner(false)}
              className="text-[10px] font-body text-text-tertiary px-1.5 py-1"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="p-5 pt-4">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-text-primary">
            {getGreeting()}, {settings.userName}
          </h1>
          <p className="text-text-secondary text-sm font-body mt-1">
            {format(new Date(), 'EEEE, MMMM d')}
          </p>
        </div>

        {/* Habits Section */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary">
              Habits
            </h2>
            {activeHabits.length > 0 && habitsDone === activeHabits.length && (
              <span className="text-[10px] font-mono text-success">All done</span>
            )}
          </div>

          {activeHabits.length === 0 && skippedHabits.length === 0 ? (
            <EmptyState message="No habits yet. Tap + to add one." />
          ) : (
            <div className="space-y-1">
              {activeHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="flex items-center justify-between bg-bg-elevated rounded-lg px-4 py-3 active:scale-[0.98] transition-transform duration-100"
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setActionHabit(habit)}
                      className="shrink-0 w-5 h-5 flex items-center justify-center text-text-tertiary"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="12" cy="19" r="2" />
                      </svg>
                    </button>
                    <span className="text-lg">{habit.emoji}</span>
                    <span className="font-body text-sm text-text-primary">{habit.name}</span>
                  </div>
                  <HabitCheckbox
                    checked={isCompleted(habit.id, today)}
                    onChange={() => handleToggleHabit(habit.id)}
                    size="md"
                  />
                </div>
              ))}

              {/* Skipped habits — greyed out at bottom */}
              {skippedHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="flex items-center justify-between bg-bg-elevated/40 rounded-lg px-4 py-3 opacity-40"
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setActionHabit(habit)}
                      className="shrink-0 w-5 h-5 flex items-center justify-center text-text-tertiary"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="12" cy="19" r="2" />
                      </svg>
                    </button>
                    <span className="text-lg">{habit.emoji}</span>
                    <span className="font-body text-sm text-text-secondary line-through">{habit.name}</span>
                  </div>
                  <span className="text-[10px] font-body text-text-tertiary">skipped</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Tasks Section */}
        <section>
          <h2 className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary mb-3">
            Tasks
          </h2>

          {tasks.length === 0 && !addingTask ? (
            <EmptyState message="Clean slate. Add something." />
          ) : (
            <div>
              {tasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={handleToggleTask}
                  onShowActions={setActionTask}
                />
              ))}
            </div>
          )}

          {/* Inline add task */}
          {addingTask ? (
            <form onSubmit={handleAddTask} className="mt-2">
              <input
                ref={inputRef}
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onBlur={() => {
                  if (!newTaskText.trim()) setAddingTask(false)
                }}
                placeholder="What do you need to do?"
                className="w-full bg-bg-elevated rounded-lg px-4 py-3 text-sm font-body text-text-primary placeholder-text-tertiary outline-none border border-border focus:border-accent transition-colors duration-150"
              />
            </form>
          ) : (
            <button
              onClick={startAddTask}
              className="mt-2 w-full text-left px-4 py-3 rounded-lg text-sm font-body text-text-tertiary hover:text-text-secondary transition-colors duration-150"
            >
              + Add task...
            </button>
          )}
        </section>

        {/* FAB — sticky at bottom of scroll area */}
        <div className="sticky bottom-4 flex justify-end pt-4 pointer-events-none">
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {showFabMenu && (
              <>
                <button
                  onClick={() => {
                    setShowFabMenu(false)
                    setEditHabit(null)
                    setShowHabitForm(true)
                  }}
                  className="flex items-center gap-2 bg-bg-surface border border-border rounded-xl px-4 py-2.5 shadow-lg active:scale-95 transition-transform duration-100"
                >
                  <span className="text-sm">🎯</span>
                  <span className="text-xs font-body font-medium text-text-primary">Add Habit</span>
                </button>
                <button
                  onClick={() => {
                    setShowFabMenu(false)
                    setShowTaskForm(true)
                  }}
                  className="flex items-center gap-2 bg-bg-surface border border-border rounded-xl px-4 py-2.5 shadow-lg active:scale-95 transition-transform duration-100"
                >
                  <span className="text-sm">📝</span>
                  <span className="text-xs font-body font-medium text-text-primary">Add Task</span>
                </button>
              </>
            )}
            <button
              onClick={() => setShowFabMenu(!showFabMenu)}
              className={`w-14 h-14 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/25 active:scale-95 transition-all duration-150 ${
                showFabMenu ? 'rotate-45' : ''
              }`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <HabitForm
        open={showHabitForm}
        onClose={() => { setShowHabitForm(false); setEditHabit(null) }}
        onSubmit={handleAddHabit}
        editHabit={editHabit}
      />
      <HabitActionSheet
        open={!!actionHabit}
        onClose={() => setActionHabit(null)}
        habit={actionHabit}
        showSkip
        onSkipToday={handleSkipToday}
        onEdit={handleEditHabit}
        onArchive={async (id) => { await archiveHabit(id); setActionHabit(null) }}
        onDelete={async (id) => { await deleteHabit(id); setActionHabit(null) }}
      />
      <TaskForm
        open={showTaskForm}
        onClose={() => setShowTaskForm(false)}
        onSubmit={handleAddTasks}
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
      <MoveTaskSheet
        open={!!moveTask}
        onClose={() => setMoveTask(null)}
        task={moveTask}
        initialMode={moveMode}
        onMove={handleMoveTask}
        onCopy={handleCopyTask}
      />
    </div>
  )
}
