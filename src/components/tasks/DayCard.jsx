import { useState, useRef } from 'react'
import { format, isToday } from 'date-fns'
import { toDateString, toShortDate, parseISO } from '../../utils/dateUtils'
import ProgressRing from '../ui/ProgressRing'

export default function DayCard({ date, tasks, onToggleTask, onAddTask, onTaskAction }) {
  const [adding, setAdding] = useState(false)
  const [newText, setNewText] = useState('')
  const inputRef = useRef(null)
  const dateStr = toDateString(date)
  const today = isToday(date)

  const totalTasks = tasks.length
  const doneTasks = tasks.filter((t) => t.done).length
  const pct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0

  function handleAdd(e) {
    e.preventDefault()
    const text = newText.trim()
    if (!text) return
    onAddTask(dateStr, text)
    setNewText('')
    setAdding(false)
  }

  function startAdd() {
    setAdding(true)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  return (
    <div
      className={`flex-shrink-0 w-[260px] bg-bg-surface rounded-xl border p-4 snap-start ${
        today ? 'border-accent' : 'border-border'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className={`font-display text-sm font-bold ${today ? 'text-accent' : 'text-text-primary'}`}>
            {format(date, 'EEEE')}
          </p>
          <p className="text-[11px] font-mono text-text-tertiary">
            {format(date, 'dd.MM.yyyy')}
          </p>
        </div>
        <ProgressRing percentage={pct} size={48} strokeWidth={4} />
      </div>

      {/* Task list */}
      <div className="space-y-1.5 min-h-[60px]">
        {tasks.length === 0 && !adding && (
          <p className="text-text-tertiary text-xs font-body italic py-2">No tasks</p>
        )}
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-start gap-2 group"
          >
            <button
              onClick={() => onToggleTask(task.id)}
              className={`mt-0.5 w-4 h-4 rounded flex-shrink-0 flex items-center justify-center border transition-all duration-150 ${
                task.done
                  ? 'bg-success border-success'
                  : 'border-text-tertiary/40 bg-transparent'
              }`}
            >
              {task.done && (
                <svg width="8" height="8" viewBox="0 0 14 14" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
                  <polyline points="2.5 7 5.5 10.5 11.5 3.5" />
                </svg>
              )}
            </button>
            <div className="flex-1 min-w-0">
              <span className={`text-xs font-body leading-tight block ${
                task.done ? 'line-through text-text-tertiary' : 'text-text-primary'
              }`}>
                {task.text}
              </span>
              {task.startTime && (
                <span className="text-[10px] font-mono text-text-tertiary mt-0.5 block">
                  {task.startTime}{task.endTime ? ` – ${task.endTime}` : ''}
                </span>
              )}
            </div>
            {task.movedFrom && (
              <span className="text-[8px] font-mono bg-accent/15 text-accent px-1 py-0.5 rounded-full whitespace-nowrap">
                ↩ {toShortDate(parseISO(task.movedFrom))}
              </span>
            )}
          </div>
        ))}

        {/* Inline add */}
        {adding ? (
          <form onSubmit={handleAdd}>
            <input
              ref={inputRef}
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onBlur={() => { if (!newText.trim()) setAdding(false) }}
              placeholder="Add task..."
              className="w-full bg-bg-elevated rounded px-2 py-1.5 text-xs font-body text-text-primary placeholder-text-tertiary outline-none border border-border focus:border-accent transition-colors duration-150"
            />
          </form>
        ) : (
          <button
            onClick={startAdd}
            className="text-text-tertiary text-xs font-body hover:text-text-secondary transition-colors duration-150 mt-1"
          >
            + Add
          </button>
        )}
      </div>
    </div>
  )
}
