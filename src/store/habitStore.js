import { create } from 'zustand'
import { db } from '../db/habitflowDB'

export const useHabitStore = create((set, get) => ({
  habits: [],
  completions: [],

  // Load all habits from Dexie
  loadHabits: async () => {
    const habits = await db.habits.orderBy('order').toArray()
    set({ habits })
  },

  // Load completions for a given month (YYYY-MM format)
  loadCompletions: async (monthStr) => {
    const startDate = `${monthStr}-01`
    const endDate = `${monthStr}-31`
    const completions = await db.habitCompletions
      .where('date')
      .between(startDate, endDate, true, true)
      .toArray()
    set({ completions })
  },

  // Add a new habit
  addHabit: async ({ name, emoji, color, createdAt, endDate, repeatDays, customDates, reminderEnabled }) => {
    const habits = get().habits
    const maxOrder = habits.length > 0
      ? Math.max(...habits.map(h => h.order))
      : -1
    const startDate = createdAt || new Date().toISOString().split('T')[0]
    const rd = repeatDays || [0, 1, 2, 3, 4, 5, 6]
    const cd = customDates || []
    const id = await db.habits.add({
      name,
      emoji,
      color,
      createdAt: startDate,
      archivedAt: null,
      endDate: endDate || null,
      repeatDays: rd,
      customDates: cd,
      skippedDates: [],
      scheduleHistory: [{ from: startDate, repeatDays: rd, customDates: cd }],
      order: maxOrder + 1,
      reminderEnabled: !!reminderEnabled,
    })
    await get().loadHabits()
    return id
  },

  // Update a habit
  updateHabit: async (id, updates) => {
    // If schedule changed, append to history
    if (updates.repeatDays || updates.customDates) {
      const habit = await db.habits.get(id)
      if (habit) {
        const history = habit.scheduleHistory || []
        const today = new Date().toISOString().split('T')[0]
        const newEntry = {
          from: today,
          repeatDays: updates.repeatDays || habit.repeatDays,
          customDates: updates.customDates || habit.customDates,
        }
        updates.scheduleHistory = [...history, newEntry]
      }
    }
    await db.habits.update(id, updates)
    await get().loadHabits()
  },

  // Archive a habit (sets archivedAt to today)
  archiveHabit: async (id) => {
    await db.habits.update(id, {
      archivedAt: new Date().toISOString().split('T')[0],
    })
    await get().loadHabits()
  },

  // Restore an archived habit
  restoreHabit: async (id) => {
    await db.habits.update(id, { archivedAt: null })
    await get().loadHabits()
  },

  // Delete a habit only if it has zero completions
  deleteHabit: async (id) => {
    const completionCount = await db.habitCompletions
      .where('habitId')
      .equals(id)
      .count()
    if (completionCount > 0) {
      await get().archiveHabit(id)
      return false // archived instead of deleted
    }
    await db.habits.delete(id)
    await get().loadHabits()
    return true
  },

  // Skip a habit for a specific date
  skipDate: async (id, date) => {
    const habit = await db.habits.get(id)
    if (!habit) return
    const skipped = habit.skippedDates || []
    if (!skipped.includes(date)) {
      await db.habits.update(id, { skippedDates: [...skipped, date] })
    }
    // Remove any completion for this date
    const existing = await db.habitCompletions
      .where('[habitId+date]')
      .equals([id, date])
      .first()
    if (existing) await db.habitCompletions.delete(existing.id)
    await get().loadHabits()
    const monthStr = date.substring(0, 7)
    await get().loadCompletions(monthStr)
  },

  // Unskip a habit for a specific date
  unskipDate: async (id, date) => {
    const habit = await db.habits.get(id)
    if (!habit) return
    const skipped = (habit.skippedDates || []).filter(d => d !== date)
    await db.habits.update(id, { skippedDates: skipped })
    await get().loadHabits()
  },

  // Toggle a habit completion for a specific date
  toggleCompletion: async (habitId, date) => {
    const existing = await db.habitCompletions
      .where('[habitId+date]')
      .equals([habitId, date])
      .first()

    if (existing) {
      await db.habitCompletions.delete(existing.id)
    } else {
      await db.habitCompletions.add({ habitId, date, done: true })
    }

    // Reload completions for the month of this date
    const monthStr = date.substring(0, 7)
    await get().loadCompletions(monthStr)
  },

  // Check if a habit is completed on a specific date
  isCompleted: (habitId, date) => {
    return get().completions.some(
      (c) => c.habitId === habitId && c.date === date && c.done
    )
  },

  // Reorder habits (drag-and-drop support)
  reorderHabits: async (orderedIds) => {
    const tx = db.transaction('rw', db.habits, async () => {
      for (let i = 0; i < orderedIds.length; i++) {
        await db.habits.update(orderedIds[i], { order: i })
      }
    })
    await tx
    await get().loadHabits()
  },
}))
