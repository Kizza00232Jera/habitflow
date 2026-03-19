import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  isToday,
  isSameDay,
  parseISO,
  getDay,
  differenceInDays,
} from 'date-fns'

// Get today as YYYY-MM-DD string
export function getToday() {
  return format(new Date(), 'yyyy-MM-dd')
}

// Get current month as YYYY-MM string
export function getCurrentMonth() {
  return format(new Date(), 'yyyy-MM')
}

// Get all days in a given month (array of Date objects)
export function getDaysInMonth(monthStr) {
  const date = parseISO(`${monthStr}-01`)
  return eachDayOfInterval({
    start: startOfMonth(date),
    end: endOfMonth(date),
  })
}

// Get the 7 days of a week starting from a given date
// weekStartsOn: 0 = Sunday, 1 = Monday
export function getWeekDays(referenceDate, weekStartsOn = 1) {
  const ref = typeof referenceDate === 'string'
    ? parseISO(referenceDate)
    : referenceDate
  const weekStart = startOfWeek(ref, { weekStartsOn })
  const weekEnd = endOfWeek(ref, { weekStartsOn })
  return eachDayOfInterval({ start: weekStart, end: weekEnd })
}

// Format a Date to YYYY-MM-DD
export function toDateString(date) {
  return format(date, 'yyyy-MM-dd')
}

// Format a Date to display format (e.g., "Mar 19")
export function toShortDate(date) {
  return format(date, 'MMM d')
}

// Format a Date to day name (e.g., "Mon", "Tue")
export function toDayName(date) {
  return format(date, 'EEE')
}

// Format a Date to full day name (e.g., "Monday")
export function toFullDayName(date) {
  return format(date, 'EEEE')
}

// Format month for display (e.g., "March 2026")
export function toMonthDisplay(monthStr) {
  return format(parseISO(`${monthStr}-01`), 'MMMM yyyy')
}

// Navigate months
export function nextMonth(monthStr) {
  const date = parseISO(`${monthStr}-01`)
  return format(addMonths(date, 1), 'yyyy-MM')
}

export function prevMonth(monthStr) {
  const date = parseISO(`${monthStr}-01`)
  return format(subMonths(date, 1), 'yyyy-MM')
}

// Navigate weeks (returns the Monday/Sunday of next/prev week)
export function nextWeek(referenceDate, weekStartsOn = 1) {
  return addWeeks(referenceDate, 1)
}

export function prevWeek(referenceDate, weekStartsOn = 1) {
  return subWeeks(referenceDate, 1)
}

// Get time-based greeting
export function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

// Get the active schedule for a habit on a specific date
// Uses scheduleHistory to find which repeatDays/customDates were active
export function getScheduleForDate(habit, dateStr) {
  const history = habit.scheduleHistory || []
  if (history.length === 0) {
    return {
      repeatDays: habit.repeatDays || [0, 1, 2, 3, 4, 5, 6],
      customDates: habit.customDates || [],
    }
  }
  // Find the last entry where from <= dateStr
  let active = history[0]
  for (const entry of history) {
    if (entry.from <= dateStr) active = entry
    else break
  }
  return active
}

// Check if a habit is scheduled for a specific date (considering history + skips)
export function isHabitScheduledForDate(habit, day, dateStr) {
  const skippedDates = habit.skippedDates || []
  if (skippedDates.includes(dateStr)) return false

  const schedule = getScheduleForDate(habit, dateStr)

  if (schedule.customDates && schedule.customDates.length > 0) {
    return schedule.customDates.includes(dateStr)
  }

  const dayOfWeek = getDay(day)
  return (schedule.repeatDays || [0, 1, 2, 3, 4, 5, 6]).includes(dayOfWeek)
}

// Re-export useful date-fns functions
export {
  format,
  parseISO,
  isToday,
  isSameDay,
  getDay,
  differenceInDays,
  startOfMonth,
  endOfMonth,
}
