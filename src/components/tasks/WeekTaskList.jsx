import { toDateString, toShortDate, parseISO } from '../../utils/dateUtils'
import { format, isToday } from 'date-fns'
import TaskItem from '../ui/TaskItem'

export default function WeekTaskList({ weekDays, tasks, onToggle, onDelete, onMove, onCopy, onBacklog }) {
  function getTasksForDate(dateStr) {
    return tasks.filter((t) => t.date === dateStr)
  }

  return (
    <div className="space-y-4">
      {weekDays.map((day) => {
        const dateStr = toDateString(day)
        const dayTasks = getTasksForDate(dateStr)
        const today = isToday(day)

        return (
          <div key={dateStr}>
            {/* Day header */}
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
              {dayTasks.length === 0 && (
                <span className="text-[10px] font-body text-text-tertiary italic">
                  — no tasks
                </span>
              )}
            </div>

            {/* Task items */}
            {dayTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggle}
                onDelete={onDelete}
                onMove={onMove}
                onCopy={onCopy}
                onBacklog={onBacklog}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
