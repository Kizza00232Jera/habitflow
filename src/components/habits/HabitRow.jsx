import HabitCheckbox from '../ui/HabitCheckbox'
import { toDateString } from '../../utils/dateUtils'
import { getDay, parseISO, isBefore, isAfter } from 'date-fns'

export default function HabitRow({ habit, days, isCompleted, onToggle, isToday, onShowActions }) {
  const repeatDays = habit.repeatDays || [0, 1, 2, 3, 4, 5, 6]
  const customDates = habit.customDates || []
  const skippedDates = habit.skippedDates || []
  const createdDate = habit.createdAt ? parseISO(habit.createdAt) : null
  const endDateParsed = habit.endDate ? parseISO(habit.endDate) : null

  function isScheduled(day) {
    const dateStr = toDateString(day)
    // Skipped dates are always muted
    if (skippedDates.includes(dateStr)) return false
    // Custom dates take priority
    if (customDates.length > 0) return customDates.includes(dateStr)
    // Check day-of-week pattern
    if (!repeatDays.includes(getDay(day))) return false
    // Check date range
    if (createdDate && isBefore(day, createdDate)) return false
    if (endDateParsed && isAfter(day, endDateParsed)) return false
    return true
  }

  return (
    <div className="flex items-center gap-1 min-h-[40px]">
      {/* Habit label + menu */}
      <div className="flex items-center gap-1 w-[90px] min-w-[90px] pr-1 py-1">
        {onShowActions && (
          <button
            onClick={() => onShowActions(habit)}
            className="shrink-0 w-4 h-4 flex items-center justify-center text-text-tertiary"
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </button>
        )}
        <span className="text-sm">{habit.emoji}</span>
        <span className="text-[11px] font-body text-text-primary truncate">{habit.name}</span>
      </div>

      {/* Day cells */}
      {days.map((day) => {
        const dateStr = toDateString(day)
        const scheduled = isScheduled(day)
        const checked = isCompleted(habit.id, dateStr)
        const isTodayCol = isToday(day)
        const isSkipped = skippedDates.includes(dateStr)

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
              <div className={`w-5 h-5 rounded-md ${
                isSkipped ? 'bg-accent-pink/15' : 'bg-border/30'
              }`} />
            )}
          </div>
        )
      })}
    </div>
  )
}
