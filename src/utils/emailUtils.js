import emailjs from '@emailjs/browser'
import { db } from '../db/habitflowDB'
import { startOfWeek, eachDayOfInterval, format } from 'date-fns'
import { getStreaks } from './statsUtils'
import { isHabitScheduledForDate, toDateString } from './dateUtils'

// Aggregate last week's data into a summary object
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
    tasks: { completedOnTime, moved, incomplete },
    insights: { wellDone, needsWork },
    overallHabitPercent:
      habitSummaries.length > 0
        ? Math.round(
            habitSummaries.reduce((sum, h) => sum + h.percentage, 0) /
              habitSummaries.length
          )
        : 0,
  }
}

const EMAIL_ACCENT_THEMES = {
  orange: { gradient1: '#F59E0B', gradient2: '#D97706', mid: '#F59E0B' },
  pink:   { gradient1: '#ECCBC9', gradient2: '#D4A5A2', mid: '#ECCBC9' },
}

// Send weekly summary email via EmailJS
export async function sendWeeklySummary(email) {
  const settings = await db.appSettings.get('settings')
  const weekStartsOn = settings?.weekStartsOn === 'sunday' ? 0 : 1
  const summary = await buildWeeklySummary(weekStartsOn)

  const emailTheme = EMAIL_ACCENT_THEMES[settings?.accentColor] || EMAIL_ACCENT_THEMES.orange

  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY

  if (!serviceId || !templateId || !publicKey) {
    throw new Error('EmailJS not configured. Add VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY to .env')
  }

  const overallColor =
    summary.overallHabitPercent >= 80 ? '#22c55e'
    : summary.overallHabitPercent >= 50 ? emailTheme.mid
    : '#ef4444'

  const habitLines = summary.habits.map((h) => {
    const bar = Math.round(h.percentage / 10)
    const filled = '█'.repeat(bar)
    const empty = '░'.repeat(10 - bar)
    return `${h.emoji} ${h.name}: ${filled}${empty} ${h.completed}/${h.total} (${h.percentage}%)`
  }).join('\n')

  const wellDone = summary.insights.wellDone.join(', ') || '—'
  const needsWork = summary.insights.needsWork.join(', ') || '—'

  await emailjs.send(
    serviceId,
    templateId,
    {
      to_email: email,
      subject: `HabitFlow Weekly Summary — ${summary.weekLabel}`,
      week_label: summary.weekLabel,
      overall_percent: `${summary.overallHabitPercent}%`,
      overall_color: overallColor,
      gradient1: emailTheme.gradient1,
      gradient2: emailTheme.gradient2,
      accent: emailTheme.mid,
      habit_lines: habitLines,
      tasks_completed: summary.tasks.completedOnTime,
      tasks_moved: summary.tasks.moved,
      tasks_incomplete: summary.tasks.incomplete,
      well_done: wellDone,
      needs_work: needsWork,
    },
    { publicKey }
  )

  // Update lastEmailSentWeek to prevent duplicate sends
  await db.appSettings.update('settings', {
    lastEmailSentWeek: summary.weekStart,
  })

  return summary
}

// ----- HTML Email Builder -----

function buildEmailHtml({ weekLabel, habits, tasks, insights, overallHabitPercent }, theme = EMAIL_ACCENT_THEMES.orange) {
  const habitRows = (habits || [])
    .map((h) => {
      const barWidth = Math.max(h.percentage, 4)
      const barColor = h.percentage >= 80 ? '#22c55e' : h.percentage >= 50 ? theme.mid : '#ef4444'
      return `
        <tr>
          <td style="padding: 8px 12px; color: #E5E5E5; font-size: 14px;">
            ${h.emoji} ${h.name}
          </td>
          <td style="padding: 8px 12px; width: 120px;">
            <div style="background: #2A2A2A; border-radius: 4px; height: 8px; width: 100%;">
              <div style="background: ${barColor}; border-radius: 4px; height: 8px; width: ${barWidth}%;"></div>
            </div>
          </td>
          <td style="padding: 8px 12px; color: #A3A3A3; font-size: 13px; text-align: right; white-space: nowrap;">
            ${h.completed}/${h.total} (${h.percentage}%)
          </td>
        </tr>`
    })
    .join('')

  const wellDoneList = (insights?.wellDone || [])
    .map((w) => `<li style="color: #22c55e; margin-bottom: 4px;">${w}</li>`)
    .join('')

  const needsWorkList = (insights?.needsWork || [])
    .map((w) => `<li style="color: ${theme.mid}; margin-bottom: 4px;">${w}</li>`)
    .join('')

  const overallColor =
    overallHabitPercent >= 80 ? '#22c55e' : overallHabitPercent >= 50 ? theme.mid : '#ef4444'

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HabitFlow Weekly Summary</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0A0A0A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0A0A0A; padding: 20px 0;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width: 480px; background-color: #141414; border-radius: 16px; overflow: hidden;">

          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, ${theme.gradient1}, ${theme.gradient2}); padding: 28px 24px; text-align: center;">
              <h1 style="margin: 0; color: #0A0A0A; font-size: 22px; font-weight: 700;">
                Weekly Summary
              </h1>
              <p style="margin: 6px 0 0; color: #0A0A0A; font-size: 13px; opacity: 0.8;">
                ${weekLabel}
              </p>
            </td>
          </tr>

          <!-- Overall Score -->
          <tr>
            <td style="padding: 24px 24px 16px; text-align: center;">
              <p style="margin: 0 0 6px; color: #A3A3A3; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">
                Overall Habit Score
              </p>
              <p style="margin: 0; color: ${overallColor}; font-size: 42px; font-weight: 700;">
                ${overallHabitPercent}%
              </p>
            </td>
          </tr>

          <!-- Habits Table -->
          <tr>
            <td style="padding: 0 24px 16px;">
              <p style="margin: 0 0 10px; color: #A3A3A3; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">
                Habits
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #1A1A1A; border-radius: 10px; overflow: hidden;">
                ${habitRows || '<tr><td style="padding: 16px; color: #A3A3A3; text-align: center;">No habits tracked</td></tr>'}
              </table>
            </td>
          </tr>

          <!-- Tasks Stats -->
          <tr>
            <td style="padding: 0 24px 16px;">
              <p style="margin: 0 0 10px; color: #A3A3A3; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">
                Tasks
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #1A1A1A; border-radius: 10px; overflow: hidden;">
                <tr>
                  <td style="padding: 14px; text-align: center; border-right: 1px solid #2A2A2A;">
                    <p style="margin: 0; color: #22c55e; font-size: 24px; font-weight: 700;">${tasks?.completedOnTime || 0}</p>
                    <p style="margin: 4px 0 0; color: #A3A3A3; font-size: 10px; text-transform: uppercase;">Completed</p>
                  </td>
                  <td style="padding: 14px; text-align: center; border-right: 1px solid #2A2A2A;">
                    <p style="margin: 0; color: ${theme.mid}; font-size: 24px; font-weight: 700;">${tasks?.moved || 0}</p>
                    <p style="margin: 4px 0 0; color: #A3A3A3; font-size: 10px; text-transform: uppercase;">Moved</p>
                  </td>
                  <td style="padding: 14px; text-align: center;">
                    <p style="margin: 0; color: #ef4444; font-size: 24px; font-weight: 700;">${tasks?.incomplete || 0}</p>
                    <p style="margin: 4px 0 0; color: #A3A3A3; font-size: 10px; text-transform: uppercase;">Incomplete</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Insights -->
          ${
            wellDoneList || needsWorkList
              ? `
          <tr>
            <td style="padding: 0 24px 16px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #1A1A1A; border-radius: 10px; overflow: hidden;">
                ${
                  wellDoneList
                    ? `
                <tr>
                  <td style="padding: 14px 14px ${needsWorkList ? '8px' : '14px'};">
                    <p style="margin: 0 0 6px; color: #22c55e; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">What went well</p>
                    <ul style="margin: 0; padding-left: 18px; font-size: 13px;">${wellDoneList}</ul>
                  </td>
                </tr>`
                    : ''
                }
                ${
                  needsWorkList
                    ? `
                <tr>
                  <td style="padding: ${wellDoneList ? '8px' : '14px'} 14px 14px;">
                    <p style="margin: 0 0 6px; color: ${theme.mid}; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Room for improvement</p>
                    <ul style="margin: 0; padding-left: 18px; font-size: 13px;">${needsWorkList}</ul>
                  </td>
                </tr>`
                    : ''
                }
              </table>
            </td>
          </tr>`
              : ''
          }

          <!-- Footer -->
          <tr>
            <td style="padding: 16px 24px 24px; text-align: center;">
              <p style="margin: 0; color: #525252; font-size: 11px;">
                Sent from HabitFlow
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
