import { useEffect, useState, useRef } from 'react'
import { useHabitStore } from '../store/habitStore'
import { useTaskStore } from '../store/taskStore'
import { useSettingsStore } from '../store/settingsStore'
import { getToday, getGreeting, getCurrentMonth, toShortDate, parseISO } from '../utils/dateUtils'
import { format } from 'date-fns'
import HabitCheckbox from '../components/ui/HabitCheckbox'
import TaskItem from '../components/ui/TaskItem'
import ProgressBar from '../components/ui/ProgressBar'
import EmptyState from '../components/ui/EmptyState'

export default function TodayPage() {
  const today = getToday()
  const settings = useSettingsStore((s) => s.settings)
  const habits = useHabitStore((s) => s.habits)
  const completions = useHabitStore((s) => s.completions)
  const toggleCompletion = useHabitStore((s) => s.toggleCompletion)
  const isCompleted = useHabitStore((s) => s.isCompleted)
  const loadCompletions = useHabitStore((s) => s.loadCompletions)

  const [tasks, setTasks] = useState([])
  const [newTaskText, setNewTaskText] = useState('')
  const [addingTask, setAddingTask] = useState(false)
  const inputRef = useRef(null)

  const activeHabits = habits.filter((h) => !h.archivedAt)

  // Load today's completions and tasks
  useEffect(() => {
    loadCompletions(getCurrentMonth())
    loadTasks()
  }, [])

  async function loadTasks() {
    const allTasks = await useTaskStore.getState().loadAllTasks()
    setTasks(allTasks.filter((t) => t.date === today))
  }

  // Calculate progress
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

  function startAddTask() {
    setAddingTask(true)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  return (
    <div className="flex-1">
      {/* Top progress bar */}
      <ProgressBar percentage={progressPct} height={3} className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40" />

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

          {activeHabits.length === 0 ? (
            <EmptyState message="No habits yet. Add one from the Month tab." />
          ) : (
            <div className="space-y-1">
              {activeHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="flex items-center justify-between bg-bg-elevated rounded-lg px-4 py-3 active:scale-[0.98] transition-transform duration-100"
                >
                  <div className="flex items-center gap-3">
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
                  onDelete={handleDeleteTask}
                  onBacklog={handleBacklogTask}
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
      </div>
    </div>
  )
}
