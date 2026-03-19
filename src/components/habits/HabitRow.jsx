import HabitCheckbox from '../ui/HabitCheckbox'
import { toDateString, isHabitScheduledForDate } from '../../utils/dateUtils'
import { parseISO, isBefore, isAfter } from 'date-fns'

export default function HabitRow({ habit, days, isCompleted, onToggle, isToday, onShowActions }) {
  const createdDate = habit.createdAt ? parseISO(habit.createdAt) : null
  const endDateParsed = habit.endDate ? parseISO(habit.endDate) : null
  const skippedDates = habit.skippedDates || []

  function isScheduled(day) {
    const dateStr = toDateString(day)
    if (createdDate && isBefore(day, createdDate)) return false
    if (endDateParsed && isAfter(day, endDateParsed)) return false
    return isHabitScheduledForDate(habit, day, dateStr)
  }

  return (
    <div className="flex items-center gap-1 min-h-[40px]">
      <div className="flex items-center gap-1 w-[110px] min-w-[110px] pr-1 py-1">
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
