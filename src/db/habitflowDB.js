import Dexie from 'dexie'

export const db = new Dexie('HabitFlowDB')

db.version(1).stores({
  habits: '++id, order, archivedAt, createdAt',
  habitCompletions: '++id, habitId, date, [habitId+date]',
  tasks: '++id, date, done, createdAt',
  movementLog: '++id, keyword, movedToDay, [keyword+movedToDay]',
  appSettings: 'id',
})
