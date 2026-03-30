import { create } from 'zustand'
import { db } from '../db/habitflowDB'

const DEFAULT_SETTINGS = {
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
  accentColor: 'orange',
  pushEnabled: false,
  pushSubscription: null,
}

export const useSettingsStore = create((set, get) => ({
  settings: DEFAULT_SETTINGS,

  // Load settings from Dexie (or create defaults)
  loadSettings: async () => {
    let settings = await db.appSettings.get('settings')
    if (!settings) {
      await db.appSettings.put(DEFAULT_SETTINGS)
      settings = DEFAULT_SETTINGS
    }
    set({ settings })
  },

  // Update one or more settings fields
  updateSettings: async (updates) => {
    const current = get().settings
    const merged = { ...current, ...updates }
    await db.appSettings.put(merged)
    set({ settings: merged })
  },
}))
