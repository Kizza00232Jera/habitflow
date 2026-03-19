import { useState, useRef } from 'react'
import { toDateString } from '../../utils/dateUtils'
import { format, isToday } from 'date-fns'
import TaskItem from '../ui/TaskItem'

export default function WeekTaskList({ weekDays, tasks, onToggle, onShowActions, onQuickAdd }) {
  const [addingForDate, setAddingForDate] = useState(null)
  const [quickText, setQuickText] = useState('')
  const inputRef = useRef(null)

  function getTasksForDate(dateStr) {
    return tasks.filter((t) => t.date === dateStr)
  }

  function startQuickAdd(dateStr) {
    setAddingForDate(dateStr)
    setQuickText('')
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  function handleQuickSubmit(e) {
    e.preventDefault()
    const text = quickText.trim()
    if (!text || !addingForDate) return
    onQuickAdd?.(addingForDate, text)
    setQuickText('')
    setAddingForDate(null)
  }

  return (
    <div className="space-y-4">
      {weekDays.map((day) => {
        const dateStr = toDateString(day)
        const dayTasks = getTasksForDate(dateStr)
        const today = isToday(day)

        return (
          <div key={dateStr}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className={`text-xs font-body font-semibold ${
                today ? 'text-accent' : 'text-text-secondary'
              }`}>
                {format(day, 'EEE d')}
              </span>
              {today && (
                <span className="text-[9px] font-mono text-accent bg-accent/10 px-1.5 py-0.5 rounded-full">
                  today
                </span>
              )}
              {dayTasks.length === 0 && addingForDate !== dateStr && (
                <span className="text-[10px] font-body text-text-tertiary italic">
                  — no tasks
                </span>
              )}
              <button
                onClick={() => startQuickAdd(dateStr)}
                className="ml-auto text-text-tertiary hover:text-accent transition-colors duration-150"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </button>
            </div>

            {dayTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggle}
                onShowActions={onShowActions}
              />
            ))}

            {addingForDate === dateStr && (
              <form onSubmit={handleQuickSubmit} className="mb-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  onBlur={() => {
                    if (!quickText.trim()) setAddingForDate(null)
                  }}
                  placeholder="Add task..."
                  className="w-full bg-bg-elevated rounded-lg px-3 py-2 text-xs font-body text-text-primary placeholder-text-tertiary outline-none border border-border focus:border-accent transition-colors duration-150"
                />
              </form>
            )}
          </div>
        )
      })}
    </div>
  )
}
