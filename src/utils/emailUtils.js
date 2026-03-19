import { db } from '../db/habitflowDB'
import { startOfWeek, endOfWeek, eachDayOfInterval, format, parseISO } from 'date-fns'
import { getHabitMonthStats, getStreaks } from './statsUtils'
import { isHabitScheduledForDate, toDateString } from './dateUtils'

// Aggregate last week's data into the payload expected by the Edge Function
export async function buildWeeklySummary(weekStartsOn = 1) {
  const now = new Date()
  // "Last week" = the most recently completed Mon–Sun (or Sun–Sat)
  const lastWeekEnd = new Date(startOfWeek(now, { weekStartsOn }).getTime() - 1)
  const lastWeekStart = startOfWeek(lastWeekEnd, { weekStartsOn })
  const days = eachDayOfInterval({ start: lastWeekStart, end: lastWeekEnd })

  const weekStartStr = toDateString(lastWeekStart)
  const weekEndStr = toDateString(lastWeekEnd)

  // Fetch all data
  const habits = await db.habits.toArray()
  const activeHabits = habits.filter((h) => !h.archivedAt)
  const completions = await db.habitCompletions.toArray()
  const tasks = await db.tasks.toArray()

  // --- Habit summary ---
  const habitSummaries = activeHabits.map((habit) => {
    const scheduledDays = days.filter((d) =>
      isHabitScheduledForDate(habit, d, toDateString(d))
    )
    const total = scheduledDays.length

    const completed = scheduledDays.filter((d) => {
      const dateStr = toDateString(d)
      return completions.some(
        (c) => c.habitId === habit.id && c.date === dateStr && c.done
      )
    }).length

    const streaks = getStreaks(habit, completions)

    return {
      name: habit.name,
      emoji: habit.emoji || '',
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      currentStreak: streaks.current,
    }
  })

  // --- Task summary ---
  const weekTasks = tasks.filter((t) => {
    if (!t.date) return false
    return t.date >= weekStartStr && t.date <= weekEndStr
  })

  const completedOnTime = weekTasks.filter((t) => t.done && !t.movedFrom).length
  const moved = weekTasks.filter((t) => t.movedFrom).length
  const incomplete = weekTasks.filter((t) => !t.done).length
  const totalTasks = weekTasks.length

  // --- What went well / what can be better ---
  const wellDone = habitSummaries
    .filter((h) => h.percentage >= 80)
    .map((h) => `${h.emoji} ${h.name} (${h.percentage}%)`)

  const needsWork = habitSummaries
    .filter((h) => h.percentage < 50 && h.total > 0)
    .map((h) => `${h.emoji} ${h.name} (${h.percentage}%)`)

  return {
    weekStart: weekStartStr,
    weekEnd: weekEndStr,
    weekLabel: `${format(lastWeekStart, 'MMM d')} – ${format(lastWeekEnd, 'MMM d, yyyy')}`,
    habits: habitSummaries,
    tasks: {
      completedOnTime,
      moved,
      incomplete,
      total: totalTasks,
    },
    insights: {
      wellDone,
      needsWork,
    },
    overallHabitPercent:
      habitSummaries.length > 0
        ? Math.round(
            habitSummaries.reduce((sum, h) => sum + h.percentage, 0) /
              habitSummaries.length
          )
        : 0,
  }
}

// Send the summary to the Supabase Edge Function
export async function sendWeeklySummary(email, supabaseUrl) {
  const settings = await db.appSettings.get('settings')
  const weekStartsOn = settings?.weekStartsOn === 'sunday' ? 0 : 1
  const summary = await buildWeeklySummary(weekStartsOn)

  const response = await fetch(`${supabaseUrl}/functions/v1/send-weekly-summary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, ...summary }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to send email: ${error}`)
  }

  // Update lastEmailSentWeek to prevent duplicate sends
  await db.appSettings.update('settings', {
    lastEmailSentWeek: summary.weekStart,
  })

  return summary
}
