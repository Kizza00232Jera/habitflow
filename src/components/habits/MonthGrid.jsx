import { useMemo, useState, useRef, useEffect } from 'react'
import HabitRow from './HabitRow'
import { toDateString, isToday as checkIsToday } from '../../utils/dateUtils'
import { format, getDay } from 'date-fns'

export default function MonthGrid({ habits, days, isCompleted, onToggle, weekStartsOn = 1, onWeekChange, onShowHabitActions }) {
  const touchStartX = useRef(0)
  const touchDelta = useRef(0)

  // Split days into week groups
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

  // Default to week containing today
  const todayWeekIndex = useMemo(() => {
    const idx = weeks.findIndex((w) =>
      w.days.some((d) => checkIsToday(d))
    )
    return idx >= 0 ? idx : 0
  }, [weeks])

  const [activeWeek, setActiveWeek] = useState(todayWeekIndex)

  const currentDays = weeks[activeWeek]?.days || []

  // Notify parent when active week changes
  useEffect(() => {
    if (currentDays.length > 0) {
      onWeekChange?.(currentDays)
    }
  }, [activeWeek, currentDays.length])

  // Per-day completion percentage — exclude skipped + non-scheduled habits
  const dayPercentages = useMemo(() => {
    const activeHabits = habits.filter((h) => !h.archivedAt)
    return currentDays.map((day) => {
      const dateStr = toDateString(day)
      const dayOfWeek = getDay(day)
      const scheduled = activeHabits.filter((h) => {
        if ((h.skippedDates || []).includes(dateStr)) return false
        const custom = h.customDates || []
        if (custom.length > 0) return custom.includes(dateStr)
        return (h.repeatDays || [0,1,2,3,4,5,6]).includes(dayOfWeek)
      })
      if (scheduled.length === 0) return 0
      const completed = scheduled.filter((h) => isCompleted(h.id, dateStr)).length
      return Math.round((completed / scheduled.length) * 100)
    })
  }, [currentDays, habits, isCompleted])

  function goToWeek(idx) {
    const clamped = Math.max(0, Math.min(weeks.length - 1, idx))
    setActiveWeek(clamped)
  }

  // Swipe handlers
  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX
    touchDelta.current = 0
  }

  function handleTouchMove(e) {
    touchDelta.current = e.touches[0].clientX - touchStartX.current
  }

  function handleTouchEnd() {
    if (touchDelta.current < -50 && activeWeek < weeks.length - 1) {
      goToWeek(activeWeek + 1)
    } else if (touchDelta.current > 50 && activeWeek > 0) {
      goToWeek(activeWeek - 1)
    }
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Week indicator dots + arrows */}
      <div className="flex items-center justify-center gap-2 mb-4">
        <button
          onClick={() => goToWeek(activeWeek - 1)}
          disabled={activeWeek === 0}
          className="text-text-tertiary disabled:opacity-20 p-1 active:scale-95 transition-all duration-100"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="flex items-center gap-1.5">
          {weeks.map((_, i) => (
            <button
              key={i}
              onClick={() => goToWeek(i)}
              className={`rounded-full transition-all duration-150 ${
                i === activeWeek
                  ? 'w-2.5 h-2.5 bg-accent'
                  : 'w-1.5 h-1.5 bg-text-tertiary/40'
              }`}
            />
          ))}
        </div>

        <button
          onClick={() => goToWeek(activeWeek + 1)}
          disabled={activeWeek === weeks.length - 1}
          className="text-text-tertiary disabled:opacity-20 p-1 active:scale-95 transition-all duration-100"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="9 6 15 12 9 18" />
          </svg>
        </button>

        <span className="text-[10px] font-mono text-text-tertiary ml-1">
          W{weeks[activeWeek]?.num}
        </span>
      </div>

      {/* Day headers */}
      <div className="flex items-end gap-1 mb-1">
        <div className="w-[90px] min-w-[90px]" />
        {currentDays.map((day) => {
          const isTodayCol = checkIsToday(day)
          return (
            <div
              key={toDateString(day)}
              className={`flex-1 flex flex-col items-center rounded-md ${
                isTodayCol ? 'bg-accent/8' : ''
              }`}
            >
              <span className="text-[9px] font-mono text-text-tertiary">
                {format(day, 'EEE').substring(0, 2)}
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

      {/* Habit rows */}
      {habits.map((habit) => (
        <HabitRow
          key={habit.id}
          habit={habit}
          days={currentDays}
          isCompleted={isCompleted}
          onToggle={onToggle}
          isToday={checkIsToday}
          onShowActions={onShowHabitActions}
        />
      ))}

      {/* Per-day percentage row */}
      <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border">
        <div className="w-[90px] min-w-[90px]">
          <span className="text-[9px] font-mono text-text-tertiary">%</span>
        </div>
        {dayPercentages.map((pct, i) => (
          <div key={i} className="flex-1 flex items-center justify-center">
            <span className={`text-[9px] font-mono ${
              pct >= 80 ? 'text-success' : pct >= 50 ? 'text-accent' : 'text-text-tertiary'
            }`}>
              {pct}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
