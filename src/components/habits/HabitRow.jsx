import HabitCheckbox from '../ui/HabitCheckbox'
import { toDateString } from '../../utils/dateUtils'
import { getDay, parseISO, isBefore, isAfter } from 'date-fns'

export default function HabitRow({ habit, days, isCompleted, onToggle, isToday }) {
  const repeatDays = habit.repeatDays || [0, 1, 2, 3, 4, 5, 6]
  const createdDate = habit.createdAt ? parseISO(habit.createdAt) : null
  const endDateParsed = habit.endDate ? parseISO(habit.endDate) : null

  function isScheduled(day) {
    // Check day-of-week pattern
    if (!repeatDays.includes(getDay(day))) return false
    // Check date range
    if (createdDate && isBefore(day, createdDate)) return false
    if (endDateParsed && isAfter(day, endDateParsed)) return false
    return true
  }

  return (
    <div className="flex items-center gap-1 min-h-[40px]">
      {/* Habit label */}
      <div className="flex items-center gap-1.5 w-[90px] min-w-[90px] pr-1 py-1">
        <span className="text-sm">{habit.emoji}</span>
        <span className="text-[11px] font-body text-text-primary truncate">{habit.name}</span>
      </div>

      {/* Day cells */}
      {days.map((day) => {
        const dateStr = toDateString(day)
        const scheduled = isScheduled(day)
        const checked = isCompleted(habit.id, dateStr)
        const isTodayCol = isToday(day)

        return (
          <div
            key={dateStr}
            className={`flex-1 flex items-center justify-center py-1 rounded-md ${
              isTodayCol ? 'bg-accent/8' : ''
            }`}
          >
            {scheduled ? (
              <HabitCheckbox
                checked={checked}
                onChange={() => onToggle(habit.id, dateStr)}
                size="sm"
              />
            ) : (
              <div className="w-5 h-5 rounded-md bg-border/30" />
            )}
          </div>
        )
      })}
    </div>
  )
}
