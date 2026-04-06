import { create } from 'zustand'
import { db } from '../db/habitflowDB'

export const useTaskStore = create((set, get) => ({
  tasks: [],

  // Load tasks for a specific date (YYYY-MM-DD) or all tasks for a date range
  loadTasksForDate: async (date) => {
    const tasks = await db.tasks.where('date').equals(date).toArray()
    set({ tasks })
  },

  // Load tasks for an entire week (array of YYYY-MM-DD strings)
  loadTasksForWeek: async (dates) => {
    const tasks = await db.tasks
      .where('date')
      .anyOf(dates)
      .toArray()
    set({ tasks })
  },

  // Load backlog tasks (date is null)
  loadBacklog: async () => {
    const tasks = await db.tasks.where('date').equals('').toArray()
    return tasks
  },

  // Load all tasks (for stats)
  loadAllTasks: async () => {
    const tasks = await db.tasks.toArray()
    set({ tasks })
    return tasks
  },

  // Add a new task
  addTask: async ({ text, date, reminders = [], startTime = null, endTime = null }) => {
    const id = await db.tasks.add({
      text,
      date: date || '',
      done: false,
      reminders,
      startTime,
      endTime,
      createdAt: new Date().toISOString(),
      completedAt: null,
      movedFrom: null,
      movedFromHistory: [],
      copiedFrom: null,
    })
    return id
  },

  // Toggle task done/undone
  toggleTask: async (id) => {
    const task = await db.tasks.get(id)
    if (!task) return
    await db.tasks.update(id, {
      done: !task.done,
      completedAt: !task.done ? new Date().toISOString() : null,
    })
  },

  // Move task to another date
  moveTask: async (id, newDate) => {
    const task = await db.tasks.get(id)
    if (!task) return

    const history = [...(task.movedFromHistory || [])]
    if (task.date) history.push(task.date)

    await db.tasks.update(id, {
      date: newDate,
      movedFrom: task.date || task.movedFrom,
      movedFromHistory: history,
    })

    // Log movement for smart suggestions
    await logMovement(task.text, newDate)
  },

  // Copy task to another date
  copyTask: async (id, targetDate) => {
    const task = await db.tasks.get(id)
    if (!task) return
    await db.tasks.add({
      text: task.text,
      date: targetDate,
      done: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
      movedFrom: null,
      movedFromHistory: [],
      copiedFrom: id,
    })
  },

  // Send task to backlog (date = empty string)
  sendToBacklog: async (id) => {
    await db.tasks.update(id, { date: '' })
  },

  // Restore from backlog to a specific date
  restoreFromBacklog: async (id, date) => {
    await db.tasks.update(id, { date })
  },

  // Delete a task
  deleteTask: async (id) => {
    await db.tasks.delete(id)
  },

  // Update task text
  updateTask: async (id, text) => {
    await db.tasks.update(id, { text })
  },
}))

// Smart move suggestion helpers

async function logMovement(taskText, targetDate) {
  const dayOfWeek = new Date(targetDate).getDay()
  const keywords = taskText
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3)

  for (const keyword of keywords) {
    const existing = await db.movementLog
      .where('[keyword+movedToDay]')
      .equals([keyword, dayOfWeek])
      .first()

    if (existing) {
      await db.movementLog.update(existing.id, {
        count: existing.count + 1,
      })
    } else {
      await db.movementLog.add({ keyword, movedToDay: dayOfWeek, count: 1 })
    }
  }
}

export async function getSuggestedDay(taskText) {
  const keywords = taskText
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3)

  let bestMatch = null
  for (const keyword of keywords) {
    const matches = await db.movementLog
      .where('keyword')
      .equals(keyword)
      .filter((item) => item.count >= 2)
      .toArray()

    for (const m of matches) {
      if (!bestMatch || m.count > bestMatch.count) bestMatch = m
    }
  }
  return bestMatch ? bestMatch.movedToDay : null
}
