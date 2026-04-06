import Dexie from 'dexie'

export const db = new Dexie('HabitFlowDB')

db.version(1).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
})

// v2: add repeatDays to habits (no index change, data-only migration)
db.version(2).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
}).upgrade(tx => {
  return tx.table('habits').toCollection().modify(habit => {
    if (!habit.repeatDays) {
      habit.repeatDays = [0, 1, 2, 3, 4, 5, 6]
    }
    if (habit.endDate === undefined) {
      habit.endDate = null
    }
  })
})

// v3: separate morning/evening notification toggles + lastExportDate
db.version(3).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
}).upgrade(tx => {
  return tx.table('appSettings').toCollection().modify(settings => {
    if (settings.morningEnabled === undefined) settings.morningEnabled = false
    if (settings.eveningEnabled === undefined) settings.eveningEnabled = false
    if (settings.lastExportDate === undefined) settings.lastExportDate = null
    // Remove old single toggle
    delete settings.notificationsEnabled
  })
})

// v4: add customDates and skippedDates to habits
db.version(4).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
}).upgrade(tx => {
  return tx.table('habits').toCollection().modify(habit => {
    if (!habit.customDates) habit.customDates = []
    if (!habit.skippedDates) habit.skippedDates = []
  })
})

// v5: add scheduleHistory to habits
db.version(5).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
}).upgrade(tx => {
  return tx.table('habits').toCollection().modify(habit => {
    if (!habit.scheduleHistory) {
      habit.scheduleHistory = [{
        from: habit.createdAt,
        repeatDays: habit.repeatDays || [0, 1, 2, 3, 4, 5, 6],
        customDates: habit.customDates || [],
      }]
    }
  })
})

// v6: add push notification fields
// habits: reminderEnabled (include in morning digest)
// tasks: reminders[] (deadline reminder types)
// appSettings: pushEnabled, pushSubscription
db.version(6).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
}).upgrade(tx => {
  tx.table('habits').toCollection().modify(habit => {
    if (habit.reminderEnabled === undefined) habit.reminderEnabled = false
  })
  tx.table('tasks').toCollection().modify(task => {
    if (!task.reminders) task.reminders = []
  })
  tx.table('appSettings').toCollection().modify(settings => {
    if (settings.pushEnabled === undefined) settings.pushEnabled = false
    if (settings.pushSubscription === undefined) settings.pushSubscription = null
  })
})

// v7: add startTime / endTime to tasks; reminders are now offset keys (not date strings)
db.version(7).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
}).upgrade(tx => {
  return tx.table('tasks').toCollection().modify(task => {
    if (task.startTime === undefined) task.startTime = null
    if (task.endTime === undefined) task.endTime = null
    // Old reminders were date strings — clear them (they won't be re-sent via QStash)
    if (Array.isArray(task.reminders) && task.reminders.some(r => r.includes('-'))) {
      task.reminders = []
    }
  })
})
