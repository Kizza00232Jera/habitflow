import {
  parseISO,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  differenceInDays,
  isWithinInterval,
  getDay,
  format,
} from 'date-fns'

// Calculate a habit's stats for a given month
// Returns { completed, activeDays, percentage }
export function getHabitMonthStats(habit, completions, targetMonth) {
  const monthStart = startOfMonth(parseISO(`${targetMonth}-01`))
  const monthEnd = endOfMonth(parseISO(`${targetMonth}-01`))
  const today = new Date()

  // Determine the active window for this habit within the month
  const createdDate = parseISO(habit.createdAt)
  const activeFrom = createdDate > monthStart ? createdDate : monthStart
  // End boundary: earliest of endDate, archivedAt, month end, or today
  const endDate = habit.endDate ? parseISO(habit.endDate) : null
  const archiveDate = habit.archivedAt ? parseISO(habit.archivedAt) : null

  let activeTo = monthEnd < today ? monthEnd : today
  if (endDate && endDate < activeTo) activeTo = endDate
  if (archiveDate && archiveDate < activeTo) activeTo = archiveDate

  // If habit wasn't active this month at all
  if (activeFrom > activeTo) {
    return { completed: 0, activeDays: 0, percentage: 0 }
  }

  const repeatDays = habit.repeatDays || [0, 1, 2, 3, 4, 5, 6]
  const customDates = habit.customDates || []
  const skippedDates = habit.skippedDates || []

  const allDaysInRange = eachDayOfInterval({ start: activeFrom, end: activeTo })

  // Count active days: custom dates OR repeat pattern, minus skipped
  const activeDays = allDaysInRange.filter((d) => {
    const dateStr = format(d, 'yyyy-MM-dd')
    if (skippedDates.includes(dateStr)) return false
    if (customDates.length > 0) return customDates.includes(dateStr)
    return repeatDays.includes(getDay(d))
  }).length

  const completed = completions.filter(
    (c) =>
      c.habitId === habit.id &&
      c.done === true &&
      isWithinInterval(parseISO(c.date), {
        start: activeFrom,
        end: activeTo,
      })
  ).length

  const percentage = activeDays > 0 ? Math.round((completed / activeDays) * 100) : 0

  return { completed, activeDays, percentage }
}

// Calculate overall progress for a day (habits + tasks)
export function getDayProgress(habits, completions, tasks, dateStr) {
  const habitsDone = completions.filter(
    (c) => c.date === dateStr && c.done
  ).length
  const totalHabits = habits.filter((h) => !h.archivedAt).length

  const dayTasks = tasks.filter((t) => t.date === dateStr)
  const tasksDone = dayTasks.filter((t) => t.done).length
  const totalTasks = dayTasks.length

  const totalItems = totalHabits + totalTasks
  const completedItems = habitsDone + tasksDone

  return {
    habitsDone,
    totalHabits,
    tasksDone,
    totalTasks,
    totalItems,
    completedItems,
    percentage: totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0,
  }
}

// Calculate streaks for a habit
// Returns { current, longest }
export function getStreaks(habit, completions) {
  // Get all completion dates for this habit, sorted ascending
  const dates = completions
    .filter((c) => c.habitId === habit.id && c.done)
    .map((c) => c.date)
    .sort()

  if (dates.length === 0) return { current: 0, longest: 0 }

  let currentStreak = 1
  let longestStreak = 1
  let tempStreak = 1

  for (let i = 1; i < dates.length; i++) {
    const prev = parseISO(dates[i - 1])
    const curr = parseISO(dates[i])
    const diff = differenceInDays(curr, prev)

    if (diff === 1) {
      tempStreak++
    } else {
      tempStreak = 1
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak
  }

  // Check if current streak is still active (includes today or yesterday)
  const lastDate = parseISO(dates[dates.length - 1])
  const today = new Date()
  const daysSinceLast = differenceInDays(today, lastDate)

  if (daysSinceLast <= 1) {
    // Rebuild current streak from the end
    currentStreak = 1
    for (let i = dates.length - 2; i >= 0; i--) {
      const prev = parseISO(dates[i])
      const curr = parseISO(dates[i + 1])
      if (differenceInDays(curr, prev) === 1) {
        currentStreak++
      } else {
        break
      }
    }
  } else {
    currentStreak = 0
  }

  return { current: currentStreak, longest: longestStreak }
}

// Get task stats for a date range
export function getTaskStats(tasks) {
  const total = tasks.length
  if (total === 0) {
    return { completedOnTime: 0, moved: 0, backlogged: 0, dropped: 0 }
  }

  const completedOnTime = tasks.filter(
    (t) => t.done && !t.movedFrom
  ).length
  const moved = tasks.filter((t) => t.movedFrom).length
  const backlogged = tasks.filter((t) => t.date === '').length
  const dropped = tasks.filter(
    (t) => !t.done && !t.movedFrom && t.date !== ''
  ).length

  return {
    completedOnTime,
    moved,
    backlogged,
    dropped,
    total,
  }
}
