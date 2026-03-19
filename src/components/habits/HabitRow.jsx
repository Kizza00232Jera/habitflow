import HabitCheckbox from '../ui/HabitCheckbox'
import { toDateString } from '../../utils/dateUtils'

export default function HabitRow({ habit, days, isCompleted, onToggle, isToday }) {
  return (
    <div className="flex items-center min-h-[40px]">
      {/* Sticky habit label */}
      <div className="sticky left-0 z-10 bg-bg-primary flex items-center gap-1.5 min-w-[110px] max-w-[110px] pr-2 py-1">
        <span className="text-sm">{habit.emoji}</span>
        <span className="text-xs font-body text-text-primary truncate">{habit.name}</span>
      </div>

      {/* Day cells */}
      <div className="flex items-center">
        {days.map((day) => {
          const dateStr = toDateString(day)
          const checked = isCompleted(habit.id, dateStr)
          const isTodayCol = isToday(day)

          return (
            <div
              key={dateStr}
              className={`flex items-center justify-center w-9 py-1 ${
                isTodayCol ? 'border-l-2 border-accent' : ''
              }`}
            >
              <HabitCheckbox
                checked={checked}
                onChange={() => onToggle(habit.id, dateStr)}
                size="sm"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
