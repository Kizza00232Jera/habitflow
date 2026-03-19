import { useEffect, useState, useMemo } from 'react'
import { useTaskStore } from '../store/taskStore'
import { useSettingsStore } from '../store/settingsStore'
import { getWeekDays, toDateString, toShortDate, nextWeek, prevWeek } from '../utils/dateUtils'
import { format } from 'date-fns'
import { db } from '../db/habitflowDB'
import DayCard from '../components/tasks/DayCard'
import MoveTaskSheet from '../components/tasks/MoveTaskSheet'
import Backlog from '../components/tasks/Backlog'
import ProgressRing from '../components/ui/ProgressRing'
import WeekBarChart from '../components/stats/WeekBarChart'

export default function WeekPage() {
  const weekStartsOn = useSettingsStore((s) => s.settings.weekStartsOn)
  const [refDate, setRefDate] = useState(new Date())
  const [tasks, setTasks] = useState([])
  const [showBacklog, setShowBacklog] = useState(false)
  const [moveTask, setMoveTask] = useState(null) // task object for move sheet

  const days = useMemo(() => getWeekDays(refDate, weekStartsOn), [refDate, weekStartsOn])
  const dateStrings = useMemo(() => days.map(toDateString), [days])

  useEffect(() => {
    loadWeekTasks()
  }, [dateStrings])

  async function loadWeekTasks() {
    const allTasks = await db.tasks
      .where('date')
      .anyOf(dateStrings)
      .toArray()
    setTasks(allTasks)
  }

  function getTasksForDate(dateStr) {
    return tasks.filter((t) => t.date === dateStr)
  }

  // Overall week progress
  const totalTasks = tasks.length
  const doneTasks = tasks.filter((t) => t.done).length
  const weekPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0

  // Bar chart data
  const chartData = useMemo(() => {
    return days.map((day) => {
      const dateStr = toDateString(day)
      const dayTasks = tasks.filter((t) => t.date === dateStr)
      return {
        day: format(day, 'EEE').substring(0, 3),
        completed: dayTasks.filter((t) => t.done).length,
        total: dayTasks.length,
      }
    })
  }, [days, tasks])

  async function handleToggleTask(taskId) {
    await useTaskStore.getState().toggleTask(taskId)
    await loadWeekTasks()
  }

  async function handleAddTask(dateStr, text) {
    await useTaskStore.getState().addTask({ text, date: dateStr })
    await loadWeekTasks()
  }

  async function handleMoveTask(taskId, newDate) {
    await useTaskStore.getState().moveTask(taskId, newDate)
    await loadWeekTasks()
  }

  async function handleCopyTask(taskId, targetDate) {
    await useTaskStore.getState().copyTask(taskId, targetDate)
    await loadWeekTasks()
  }

  function handleTaskAction(taskId) {
    const task = tasks.find((t) => t.id === taskId)
    if (task) setMoveTask(task)
  }

  async function handleRestoreFromBacklog(taskId) {
    // Restore to today
    const todayStr = toDateString(new Date())
    await useTaskStore.getState().restoreFromBacklog(taskId, todayStr)
    await loadWeekTasks()
  }

  return (
    <div className="flex-1">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setRefDate(prevWeek(refDate, weekStartsOn))}
              className="text-text-tertiary p-1 active:scale-95 transition-transform duration-100"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <h1 className="font-display text-lg font-bold text-text-primary">
              Week of {toShortDate(days[0])}
            </h1>
            <button
              onClick={() => setRefDate(nextWeek(refDate, weekStartsOn))}
              className="text-text-tertiary p-1 active:scale-95 transition-transform duration-100"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </button>
          </div>

          <button
            onClick={() => setShowBacklog(true)}
            className="text-[11px] font-body text-accent bg-accent/10 px-2.5 py-1.5 rounded-lg active:scale-95 transition-transform duration-100"
          >
            Backlog
          </button>
        </div>

        {/* Overall week progress */}
        <div className="flex items-center justify-center mb-5">
          <ProgressRing percentage={weekPct} size={80} strokeWidth={6} />
        </div>

        {/* Day cards — horizontal scroll */}
        <div className="overflow-x-auto -mx-5 px-5 pb-2 snap-x snap-mandatory">
          <div className="flex gap-3" style={{ width: 'max-content' }}>
            {days.map((day) => {
              const dateStr = toDateString(day)
              return (
                <DayCard
                  key={dateStr}
                  date={day}
                  tasks={getTasksForDate(dateStr)}
                  onToggleTask={handleToggleTask}
                  onAddTask={handleAddTask}
                  onTaskAction={handleTaskAction}
                />
              )
            })}
          </div>
        </div>

        {/* Week bar chart */}
        <div className="mt-6">
          <h3 className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary mb-3">
            This Week
          </h3>
          <div className="bg-bg-surface rounded-xl border border-border p-4">
            <WeekBarChart data={chartData} />
          </div>
        </div>
      </div>

      {/* Move/Copy sheet */}
      <MoveTaskSheet
        open={!!moveTask}
        onClose={() => setMoveTask(null)}
        task={moveTask}
        onMove={handleMoveTask}
        onCopy={handleCopyTask}
      />

      {/* Backlog drawer */}
      <Backlog
        open={showBacklog}
        onClose={() => setShowBacklog(false)}
        onRestore={handleRestoreFromBacklog}
      />
    </div>
  )
}
