import { db } from './habitflowDB'
import { format, subDays } from 'date-fns'

// Seeds example data on first launch only
export async function seedIfEmpty() {
  const existingSettings = await db.appSettings.get('settings')
  if (existingSettings?.seeded) return // Already seeded

  const today = new Date()
  const todayStr = format(today, 'yyyy-MM-dd')

  // --- Habits ---
  const coldShowerId = await db.habits.add({
    name: 'Cold Shower',
    emoji: '🚿',
    color: '#3B82F6',
    createdAt: format(subDays(today, 18), 'yyyy-MM-dd'),
    archivedAt: null,
    endDate: null,
    order: 0,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    customDates: [],
    skippedDates: [],
    scheduleHistory: [{ from: format(subDays(today, 18), 'yyyy-MM-dd'), repeatDays: [0,1,2,3,4,5,6], customDates: [] }],
  })

  const readingId = await db.habits.add({
    name: 'Read 30 min',
    emoji: '📚',
    color: '#F97316',
    createdAt: format(subDays(today, 18), 'yyyy-MM-dd'),
    archivedAt: null,
    endDate: null,
    order: 1,
    repeatDays: [1, 2, 3, 4, 5],
    customDates: [],
    skippedDates: [],
    scheduleHistory: [{ from: format(subDays(today, 18), 'yyyy-MM-dd'), repeatDays: [1,2,3,4,5], customDates: [] }],
  })

  const meditationId = await db.habits.add({
    name: 'Meditation',
    emoji: '🧘',
    color: '#8B5CF6',
    createdAt: format(subDays(today, 18), 'yyyy-MM-dd'),
    archivedAt: null,
    endDate: format(subDays(today, 5), 'yyyy-MM-dd'),
    order: 2,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    customDates: [],
    skippedDates: [],
    scheduleHistory: [{ from: format(subDays(today, 18), 'yyyy-MM-dd'), repeatDays: [0,1,2,3,4,5,6], customDates: [] }],
  })

  // --- Completions (scattered over last 14 days) ---
  const completions = []
  for (let i = 1; i <= 14; i++) {
    const dateStr = format(subDays(today, i), 'yyyy-MM-dd')

    // Cold Shower: completed ~70% of days
    if (i % 3 !== 0) {
      completions.push({ habitId: coldShowerId, date: dateStr, done: true })
    }

    // Reading: completed ~85% of days
    if (i % 7 !== 0) {
      completions.push({ habitId: readingId, date: dateStr, done: true })
    }

    // Meditation: only before it was archived (more than 5 days ago)
    if (i > 5 && i % 2 === 0) {
      completions.push({ habitId: meditationId, date: dateStr, done: true })
    }
  }
  await db.habitCompletions.bulkAdd(completions)

  // --- Tasks ---
  const tasks = [
    {
      text: 'Review GSAP animations',
      date: todayStr,
      done: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
      movedFrom: format(subDays(today, 1), 'yyyy-MM-dd'),
      movedFromHistory: [format(subDays(today, 1), 'yyyy-MM-dd')],
      copiedFrom: null,
    },
    {
      text: 'Push HabitFlow to GitHub',
      date: todayStr,
      done: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
      movedFrom: null,
      movedFromHistory: [],
      copiedFrom: null,
    },
    {
      text: 'Grocery shopping',
      date: todayStr,
      done: true,
      createdAt: subDays(today, 1).toISOString(),
      completedAt: new Date().toISOString(),
      movedFrom: null,
      movedFromHistory: [],
      copiedFrom: null,
    },
    {
      text: 'Gym session',
      date: format(subDays(today, 1), 'yyyy-MM-dd'),
      done: true,
      createdAt: subDays(today, 2).toISOString(),
      completedAt: subDays(today, 1).toISOString(),
      movedFrom: null,
      movedFromHistory: [],
      copiedFrom: null,
    },
  ]
  await db.tasks.bulkAdd(tasks)

  // --- Default settings ---
  await db.appSettings.put({
    id: 'settings',
    userName: 'Antonio',
    weekStartsOn: 1,
    morningNotificationTime: '08:00',
    eveningNotificationTime: '21:00',
    morningEnabled: false,
    eveningEnabled: false,
    emailSummaryEnabled: false,
    emailAddress: null,
    lastEmailSentWeek: null,
    lastExportDate: null,
    theme: 'dark',
    seeded: true,
  })
}
