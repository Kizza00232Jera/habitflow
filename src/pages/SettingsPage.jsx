import { useState, useRef } from 'react'
import { useSettingsStore } from '../store/settingsStore'
import { db } from '../db/habitflowDB'
import { requestPermission } from '../utils/notificationUtils'
import { sendWeeklySummary } from '../utils/emailUtils'
import BottomSheet from '../components/ui/BottomSheet'

export default function SettingsPage() {
  const settings = useSettingsStore((s) => s.settings)
  const updateSettings = useSettingsStore((s) => s.updateSettings)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [testEmailStatus, setTestEmailStatus] = useState(null)
  const [exportStatus, setExportStatus] = useState(null)
  const [importPreview, setImportPreview] = useState(null)
  const [importData, setImportData] = useState(null)
  const [importStatus, setImportStatus] = useState(null)
  const fileInputRef = useRef(null)

  // --- Notification toggles ---

  async function handleToggleMorning() {
    if (!settings.morningEnabled) {
      const granted = await requestPermission()
      if (granted) await updateSettings({ morningEnabled: true })
    } else {
      await updateSettings({ morningEnabled: false })
    }
  }

  async function handleToggleEvening() {
    if (!settings.eveningEnabled) {
      const granted = await requestPermission()
      if (granted) await updateSettings({ eveningEnabled: true })
    } else {
      await updateSettings({ eveningEnabled: false })
    }
  }

  // --- Export ---

  async function handleExport() {
    try {
      const data = {
        habits: await db.habits.toArray(),
        habitCompletions: await db.habitCompletions.toArray(),
        tasks: await db.tasks.toArray(),
        movementLog: await db.movementLog.toArray(),
        appSettings: await db.appSettings.toArray(),
        exportedAt: new Date().toISOString(),
      }
      const dateStr = new Date().toISOString().split('T')[0]
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `habitflow-backup-${dateStr}.json`
      a.click()
      URL.revokeObjectURL(url)
      await updateSettings({ lastExportDate: dateStr })
      setExportStatus('success')
      setTimeout(() => setExportStatus(null), 4000)
    } catch {
      setExportStatus('error')
      setTimeout(() => setExportStatus(null), 3000)
    }
  }

  // --- Import ---

  function handleFileSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result)
        if (!data.habits || !data.tasks || !data.habitCompletions) {
          setImportStatus('invalid')
          setTimeout(() => setImportStatus(null), 3000)
          return
        }
        setImportData(data)
        setImportPreview({
          habits: data.habits?.length || 0,
          completions: data.habitCompletions?.length || 0,
          tasks: data.tasks?.length || 0,
          exportedAt: data.exportedAt || 'Unknown date',
        })
      } catch {
        setImportStatus('invalid')
        setTimeout(() => setImportStatus(null), 3000)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  async function handleImportReplace() {
    if (!importData) return
    try {
      await db.delete()
      await db.open()
      if (importData.habits) await db.habits.bulkAdd(importData.habits)
      if (importData.habitCompletions) await db.habitCompletions.bulkAdd(importData.habitCompletions)
      if (importData.tasks) await db.tasks.bulkAdd(importData.tasks)
      if (importData.movementLog) await db.movementLog.bulkAdd(importData.movementLog)
      if (importData.appSettings) {
        for (const s of importData.appSettings) await db.appSettings.put(s)
      }
      setImportPreview(null)
      setImportData(null)
      window.location.reload()
    } catch {
      setImportStatus('error')
      setTimeout(() => setImportStatus(null), 3000)
    }
  }

  async function handleImportMerge() {
    if (!importData) return
    try {
      const addIfMissing = async (table, records) => {
        for (const record of records) {
          const existing = await table.get(record.id)
          if (!existing) await table.add(record)
        }
      }
      if (importData.habits) await addIfMissing(db.habits, importData.habits)
      if (importData.habitCompletions) await addIfMissing(db.habitCompletions, importData.habitCompletions)
      if (importData.tasks) await addIfMissing(db.tasks, importData.tasks)
      if (importData.movementLog) await addIfMissing(db.movementLog, importData.movementLog)
      setImportPreview(null)
      setImportData(null)
      window.location.reload()
    } catch {
      setImportStatus('error')
      setTimeout(() => setImportStatus(null), 3000)
    }
  }

  // --- Clear ---

  async function handleClearData() {
    await db.habits.clear()
    await db.habitCompletions.clear()
    await db.tasks.clear()
    await db.movementLog.clear()
    await db.appSettings.put({
      id: 'settings',
      userName: '',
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
      seeded: true,
    })
    window.location.reload()
  }

  return (
    <div className="flex-1">
      <div className="p-5">
        <h1 className="font-display text-2xl font-bold text-text-primary mb-6">Settings</h1>

        {/* User Name */}
        <section className="mb-6">
          <label className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary block mb-1.5">
            Your Name
          </label>
          <input
            type="text"
            value={settings.userName}
            onChange={(e) => updateSettings({ userName: e.target.value })}
            className="w-full bg-bg-elevated rounded-lg px-4 py-3 text-sm font-body text-text-primary outline-none border border-border focus:border-accent transition-colors duration-150"
          />
        </section>

        {/* Accent Color */}
        <section className="mb-6">
          <label className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary block mb-3">
            Accent Color
          </label>
          <div className="flex gap-3">
            {[
              { id: 'orange', label: 'Orange', color: '#F97316' },
              { id: 'pink', label: 'Pink', color: '#ECCBC9' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => updateSettings({ accentColor: opt.id })}
                className={`flex items-center gap-2.5 flex-1 bg-bg-elevated rounded-lg px-4 py-3 border transition-colors duration-150 ${
                  (settings.accentColor || 'orange') === opt.id
                    ? 'border-accent'
                    : 'border-border'
                }`}
              >
                <div
                  className="w-5 h-5 rounded-full shrink-0"
                  style={{ backgroundColor: opt.color }}
                />
                <span className="text-sm font-body text-text-primary">{opt.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Notifications */}
        <section className="mb-6">
          <label className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary block mb-3">
            Reminders
          </label>

          <div className="space-y-3">
            {/* Morning */}
            <div className="bg-bg-elevated rounded-lg px-4 py-3">
              <button
                onClick={handleToggleMorning}
                className="w-full flex items-center justify-between"
              >
                <span className="text-sm font-body text-text-primary">Morning reminder</span>
                <div className={`w-10 h-6 rounded-full transition-colors duration-150 flex items-center ${
                  settings.morningEnabled ? 'bg-accent justify-end' : 'bg-border justify-start'
                }`}>
                  <div className="w-5 h-5 bg-white rounded-full mx-0.5 shadow-sm" />
                </div>
              </button>
              {settings.morningEnabled && (
                <input
                  type="time"
                  value={settings.morningNotificationTime}
                  onChange={(e) => updateSettings({ morningNotificationTime: e.target.value })}
                  className="mt-2 w-full bg-bg-primary rounded-lg px-3 py-2 text-xs font-mono text-text-primary outline-none border border-border focus:border-accent transition-colors duration-150"
                />
              )}
            </div>

            {/* Evening */}
            <div className="bg-bg-elevated rounded-lg px-4 py-3">
              <button
                onClick={handleToggleEvening}
                className="w-full flex items-center justify-between"
              >
                <span className="text-sm font-body text-text-primary">Evening reminder</span>
                <div className={`w-10 h-6 rounded-full transition-colors duration-150 flex items-center ${
                  settings.eveningEnabled ? 'bg-accent justify-end' : 'bg-border justify-start'
                }`}>
                  <div className="w-5 h-5 bg-white rounded-full mx-0.5 shadow-sm" />
                </div>
              </button>
              {settings.eveningEnabled && (
                <input
                  type="time"
                  value={settings.eveningNotificationTime}
                  onChange={(e) => updateSettings({ eveningNotificationTime: e.target.value })}
                  className="mt-2 w-full bg-bg-primary rounded-lg px-3 py-2 text-xs font-mono text-text-primary outline-none border border-border focus:border-accent transition-colors duration-150"
                />
              )}
            </div>
          </div>
        </section>

        {/* Email Summary */}
        <section className="mb-6">
          <label className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary block mb-3">
            Weekly Email Summary
          </label>

          <div className="bg-bg-elevated rounded-lg px-4 py-3">
            <button
              onClick={() => updateSettings({ emailSummaryEnabled: !settings.emailSummaryEnabled })}
              className="w-full flex items-center justify-between"
            >
              <span className="text-sm font-body text-text-primary">
                {settings.emailSummaryEnabled ? 'Email summary enabled' : 'Enable email summary'}
              </span>
              <div className={`w-10 h-6 rounded-full transition-colors duration-150 flex items-center ${
                settings.emailSummaryEnabled ? 'bg-accent justify-end' : 'bg-border justify-start'
              }`}>
                <div className="w-5 h-5 bg-white rounded-full mx-0.5 shadow-sm" />
              </div>
            </button>

            {settings.emailSummaryEnabled && (
              <>
                <input
                  type="email"
                  value={settings.emailAddress || ''}
                  onChange={(e) => updateSettings({ emailAddress: e.target.value })}
                  placeholder="your@email.com"
                  className="mt-2 w-full bg-bg-primary rounded-lg px-3 py-2 text-sm font-body text-text-primary placeholder-text-tertiary outline-none border border-border focus:border-accent transition-colors duration-150"
                />
                {settings.emailAddress && (
                  <>
                    <button
                      onClick={async () => {
                        setTestEmailStatus('sending')
                        try {
                          await sendWeeklySummary(settings.emailAddress)
                          setTestEmailStatus('success')
                        } catch {
                          setTestEmailStatus('error')
                        }
                        setTimeout(() => setTestEmailStatus(null), 4000)
                      }}
                      disabled={testEmailStatus === 'sending'}
                      className="mt-2 w-full py-3 rounded-lg text-sm font-body font-semibold bg-accent text-white active:scale-[0.98] transition-transform duration-100 disabled:opacity-50"
                    >
                      {testEmailStatus === 'sending'
                        ? 'Sending...'
                        : testEmailStatus === 'success'
                        ? 'Sent!'
                        : testEmailStatus === 'error'
                        ? 'Failed — check EmailJS config'
                        : 'Send summary now'}
                    </button>
                    <p className="mt-2 text-[10px] font-body text-text-tertiary text-center">
                      When enabled, you'll also be prompted every Monday to send last week's summary
                    </p>
                  </>
                )}
              </>
            )}
          </div>
        </section>

        {/* Data Management */}
        <section className="mb-6">
          <label className="text-[11px] font-body font-semibold tracking-widest uppercase text-text-tertiary block mb-3">
            Data
          </label>

          <div className="space-y-2">
            {/* Export */}
            <button
              onClick={handleExport}
              className="w-full flex items-center justify-between bg-bg-elevated rounded-lg px-4 py-3 active:scale-[0.98] transition-transform duration-100"
            >
              <span className="text-sm font-body text-text-primary">Export data</span>
              <span className="text-[10px] font-mono text-text-tertiary">JSON</span>
            </button>
            {exportStatus === 'success' && (
              <p className="text-[10px] font-body text-success px-1">
                Saved to your Downloads folder.
              </p>
            )}
            {exportStatus === 'error' && (
              <p className="text-[10px] font-body text-accent-pink px-1">Export failed.</p>
            )}

            {/* Import */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-between bg-bg-elevated rounded-lg px-4 py-3 active:scale-[0.98] transition-transform duration-100"
            >
              <span className="text-sm font-body text-text-primary">Import data</span>
              <span className="text-[10px] font-mono text-text-tertiary">JSON</span>
            </button>
            <p className="text-[10px] font-body text-text-tertiary px-1">
              Look for a file named habitflow-backup-*.json
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="hidden"
            />
            {importStatus === 'invalid' && (
              <p className="text-[10px] font-body text-accent-pink px-1">Invalid backup file.</p>
            )}
            {importStatus === 'error' && (
              <p className="text-[10px] font-body text-accent-pink px-1">Import failed.</p>
            )}

            {/* Clear */}
            {!showClearConfirm ? (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="w-full flex items-center bg-bg-elevated rounded-lg px-4 py-3 active:scale-[0.98] transition-transform duration-100"
              >
                <span className="text-sm font-body text-accent-pink">Clear all data</span>
              </button>
            ) : (
              <div className="bg-accent-pink/10 border border-accent-pink/30 rounded-lg p-4">
                <p className="text-xs font-body text-text-primary mb-3">
                  This will permanently delete all habits, tasks, and settings. This cannot be undone.
                </p>
                <button
                  onClick={handleExport}
                  className="w-full py-2 mb-3 rounded-lg text-xs font-body font-medium bg-accent/15 text-accent active:scale-[0.98] transition-transform duration-100"
                >
                  Export data first
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="flex-1 py-2 rounded-lg text-xs font-body font-medium bg-bg-elevated text-text-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleClearData}
                    className="flex-1 py-2 rounded-lg text-xs font-body font-medium bg-accent-pink text-white"
                  >
                    Delete Everything
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* App Info */}
        <div className="text-center pt-4 pb-8">
          <p className="text-[10px] font-mono text-text-tertiary">HabitFlow v1.0</p>
        </div>
      </div>

      {/* Import Preview Sheet */}
      <BottomSheet
        open={!!importPreview}
        onClose={() => { setImportPreview(null); setImportData(null) }}
        title="Import Backup"
      >
        {importPreview && (
          <div className="space-y-4">
            <div className="bg-bg-elevated rounded-lg p-3 space-y-1">
              <p className="text-xs font-body text-text-secondary">
                This backup contains:
              </p>
              <p className="text-sm font-mono text-text-primary">
                {importPreview.habits} habits · {importPreview.completions} completions · {importPreview.tasks} tasks
              </p>
              <p className="text-[10px] font-mono text-text-tertiary">
                Exported: {importPreview.exportedAt.split('T')[0]}
              </p>
            </div>

            <div className="space-y-2">
              <button
                onClick={handleImportReplace}
                className="w-full bg-accent text-white font-body font-semibold text-sm py-3 rounded-xl active:scale-[0.98] transition-transform duration-100"
              >
                Replace all data
              </button>
              <p className="text-[10px] font-body text-text-tertiary text-center">
                Clears current data and restores from backup
              </p>

              <button
                onClick={handleImportMerge}
                className="w-full bg-bg-elevated text-text-primary font-body font-medium text-sm py-3 rounded-xl border border-border active:scale-[0.98] transition-transform duration-100"
              >
                Merge with existing
              </button>
              <p className="text-[10px] font-body text-text-tertiary text-center">
                Adds missing records, keeps your current data
              </p>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
