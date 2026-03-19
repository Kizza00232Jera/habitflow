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
    <div className="space-y-2">
      {weekDays.map((day) => {
        const dateStr = toDateString(day)
        const dayTasks = getTasksForDate(dateStr)
        const today = isToday(day)

        return (
          <div key={dateStr} className={`bg-bg-surface rounded-xl border px-3 py-3 ${
            today ? 'border-accent/30' : 'border-border'
          }`}>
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
                className="ml-auto bg-accent text-white text-[10px] font-body font-medium px-2.5 py-1 rounded-lg active:scale-95 transition-transform duration-100"
              >
                + Add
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
