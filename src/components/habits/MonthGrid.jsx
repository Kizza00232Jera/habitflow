import { useMemo } from 'react'
import HabitRow from './HabitRow'
import { toDateString, toDayName, isToday as checkIsToday } from '../../utils/dateUtils'
import { format, getDay } from 'date-fns'

export default function MonthGrid({ habits, days, isCompleted, onToggle, weekStartsOn = 1 }) {
  // Group days by week number for week labels
  const weeks = useMemo(() => {
    const grouped = []
    let currentWeek = []
    let weekNum = 1

    days.forEach((day, i) => {
      currentWeek.push(day)
      const dayOfWeek = getDay(day)
      const isLastDayOfWeek = dayOfWeek === (weekStartsOn === 1 ? 0 : 6)

      if (isLastDayOfWeek || i === days.length - 1) {
        grouped.push({ num: weekNum, days: currentWeek })
        currentWeek = []
        weekNum++
      }
    })

    return grouped
  }, [days, weekStartsOn])

  // Calculate per-day completion percentage
  const dayPercentages = useMemo(() => {
    return days.map((day) => {
      const dateStr = toDateString(day)
      const activeHabits = habits.filter((h) => !h.archivedAt)
      if (activeHabits.length === 0) return 0
      const completed = activeHabits.filter((h) => isCompleted(h.id, dateStr)).length
      return Math.round((completed / activeHabits.length) * 100)
    })
  }, [days, habits, isCompleted])

  return (
    <div className="overflow-x-auto -mx-5 px-0">
      <div className="inline-flex flex-col min-w-full">
        {/* Week labels + day headers */}
        <div className="flex items-end mb-1">
          {/* Spacer for sticky column */}
          <div className="sticky left-0 z-10 bg-bg-primary min-w-[110px] max-w-[110px] pr-2" />

          <div className="flex">
            {days.map((day) => {
              const isTodayCol = checkIsToday(day)
              return (
                <div
                  key={toDateString(day)}
                  className={`flex flex-col items-center w-9 ${
                    isTodayCol ? 'border-l-2 border-accent' : ''
                  }`}
                >
                  <span className="text-[9px] font-mono text-text-tertiary">
                    {format(day, 'EEE').charAt(0) + format(day, 'EEE').charAt(1)}
                  </span>
                  <span className={`text-[10px] font-mono ${
                    isTodayCol ? 'text-accent font-semibold' : 'text-text-secondary'
                  }`}>
                    {format(day, 'd')}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Habit rows */}
        {habits.map((habit) => (
          <HabitRow
            key={habit.id}
            habit={habit}
            days={days}
            isCompleted={isCompleted}
            onToggle={onToggle}
            isToday={checkIsToday}
          />
        ))}

        {/* Per-day percentage row */}
        <div className="flex items-center mt-2 pt-2 border-t border-border">
          <div className="sticky left-0 z-10 bg-bg-primary min-w-[110px] max-w-[110px] pr-2">
            <span className="text-[9px] font-mono text-text-tertiary">%</span>
          </div>
          <div className="flex">
            {dayPercentages.map((pct, i) => (
              <div key={i} className="flex items-center justify-center w-9">
                <span className={`text-[9px] font-mono ${
                  pct >= 80 ? 'text-success' : pct >= 50 ? 'text-accent' : 'text-text-tertiary'
                }`}>
                  {pct}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
