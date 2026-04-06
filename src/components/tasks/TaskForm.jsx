import { useState } from 'react'
import { addDays, format } from 'date-fns'
import { toDateString } from '../../utils/dateUtils'
import { calcFireTimestamp } from '../../utils/reminderUtils'
import BottomSheet from '../ui/BottomSheet'

const WITH_TIME_OPTIONS = [
  { key: '15min',  label: '15 min before' },
  { key: '1hour',  label: '1 hour before' },
  { key: '3hours', label: '3 hours before' },
  { key: '1day',   label: '1 day before' },
]

const NO_TIME_OPTIONS = [
  { key: 'morning', label: 'Morning of day' },
  { key: '1day',    label: '1 day before' },
  { key: '2days',   label: '2 days before' },
  { key: '3days',   label: '3 days before' },
]

export default function TaskForm({ open, onClose, onSubmit }) {
  const [text, setText] = useState('')
  const [selectedDays, setSelectedDays] = useState([])
  const [unscheduled, setUnscheduled] = useState(false)
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [showTimePicker, setShowTimePicker] = useState(false)
  const [reminders, setReminders] = useState([])

  const today = new Date()
  const todayStr = toDateString(today)
  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(today, i))

  const futureDates = selectedDays.filter((d) => d >= todayStr)
  const earliestFuture = futureDates.length > 0 ? [...futureDates].sort()[0] : null
  const showExtras = futureDates.length > 0
  const hasTime = startTime.trim() !== ''

  // Only show preset options whose fire time is still in the future
  const now = Date.now()
  const baseOptions = hasTime ? WITH_TIME_OPTIONS : NO_TIME_OPTIONS
  const availableOptions = earliestFuture
    ? baseOptions.filter(({ key }) => {
        const ts = calcFireTimestamp(earliestFuture, hasTime ? startTime : null, key)
        return ts !== null && ts * 1000 > now
      })
    : []

  function toggleReminder(key) {
    setReminders((prev) =>
      prev.includes(key) ? prev.filter((r) => r !== key) : [...prev, key]
    )
  }

  function toggleDay(dateStr) {
    setUnscheduled(false)
    setSelectedDays((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr]
    )
  }

  function toggleUnscheduled() {
    setUnscheduled(!unscheduled)
    setSelectedDays([])
    setReminders([])
  }

  function handleTimeToggle() {
    if (showTimePicker) {
      setShowTimePicker(false)
      setStartTime('')
      setEndTime('')
      setReminders([])
    } else {
      setShowTimePicker(true)
    }
  }

  function handleStartTimeChange(e) {
    setStartTime(e.target.value)
    // Clear reminders when time changes to avoid stale keys
    setReminders([])
  }

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    if (!unscheduled && selectedDays.length === 0) return

    if (unscheduled) {
      onSubmit({ text: trimmed, dates: [''], reminders: [], startTime: null, endTime: null })
    } else {
      onSubmit({
        text: trimmed,
        dates: selectedDays,
        reminders,
        startTime: startTime || null,
        endTime: endTime || null,
      })
    }
    setText('')
    setSelectedDays([])
    setUnscheduled(false)
    setStartTime('')
    setEndTime('')
    setShowTimePicker(false)
    setReminders([])
    onClose()
  }

  const canSubmit = text.trim() && (unscheduled || selectedDays.length > 0)

  return (
    <BottomSheet open={open} onClose={onClose} title="Add Task">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Text input */}
        <div>
          <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
            What do you need to do?
          </label>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Review GSAP animations"
            autoFocus
            className="w-full bg-bg-elevated rounded-lg px-4 py-3 text-sm font-body text-text-primary placeholder-text-tertiary outline-none border border-border focus:border-accent transition-colors duration-150"
          />
        </div>

        {/* Day picker */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider">
              Which day(s)?
            </label>
            <button
              type="button"
              onClick={toggleUnscheduled}
              className={`text-[10px] font-body font-medium px-2.5 py-1 rounded-lg transition-all duration-150 ${
                unscheduled
                  ? 'bg-accent/15 text-accent'
                  : 'bg-bg-elevated text-text-tertiary'
              }`}
            >
              Unscheduled
            </button>
          </div>

          {!unscheduled && (
            <>
              <div className="grid grid-cols-7 gap-1.5">
                {nextDays.map((day) => {
                  const dateStr = toDateString(day)
                  const isSelected = selectedDays.includes(dateStr)
                  const isToday = dateStr === todayStr
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => toggleDay(dateStr)}
                      className={`flex flex-col items-center py-1.5 rounded-lg text-center transition-all duration-150 active:scale-95 ${
                        isSelected
                          ? 'bg-accent/20 border border-accent'
                          : 'bg-bg-elevated border border-transparent'
                      }`}
                    >
                      <span className="text-[9px] font-mono text-text-tertiary">
                        {format(day, 'EEE').substring(0, 2)}
                      </span>
                      <span className={`text-[11px] font-mono ${
                        isToday ? 'text-accent font-semibold' : 'text-text-primary'
                      }`}>
                        {format(day, 'd')}
                      </span>
                    </button>
                  )
                })}
              </div>
              {selectedDays.length > 0 && (
                <p className="text-[10px] font-mono text-text-tertiary mt-1.5">
                  {selectedDays.length} day{selectedDays.length !== 1 ? 's' : ''} selected
                </p>
              )}
            </>
          )}

          {unscheduled && (
            <p className="text-xs font-body text-text-tertiary italic py-3 text-center">
              Task will be saved without a date. You can schedule it later.
            </p>
          )}
        </div>

        {/* Time picker — only when future dates selected */}
        {showExtras && (
          <div>
            <button
              type="button"
              onClick={handleTimeToggle}
              className={`flex items-center gap-1.5 text-xs font-body transition-colors duration-150 ${
                showTimePicker ? 'text-accent' : 'text-text-tertiary'
              }`}
            >
              <span className={`text-sm leading-none transition-transform duration-150 inline-block ${showTimePicker ? 'rotate-45' : ''}`}>+</span>
              Add time
            </button>

            {showTimePicker && (
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1">
                  <label className="text-[10px] font-body text-text-tertiary block mb-1">Start</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={handleStartTimeChange}
                    className="w-full bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm font-mono text-text-primary outline-none focus:border-accent transition-colors duration-150"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] font-body text-text-tertiary block mb-1">End (optional)</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm font-mono text-text-primary outline-none focus:border-accent transition-colors duration-150"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Reminder presets — only when future dates selected */}
        {showExtras && availableOptions.length > 0 && (
          <div>
            <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-2">
              Remind me
            </label>
            <div className="flex flex-wrap gap-2">
              {availableOptions.map(({ key, label }) => {
                const isSelected = reminders.includes(key)
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleReminder(key)}
                    className={`text-[12px] font-body px-3 py-1.5 rounded-full border transition-all duration-150 active:scale-95 ${
                      isSelected
                        ? 'bg-accent/15 border-accent text-accent'
                        : 'bg-bg-elevated border-border text-text-tertiary'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-accent text-white font-body font-semibold text-sm py-3 rounded-xl active:scale-[0.98] transition-transform duration-100 disabled:opacity-40"
        >
          {unscheduled
            ? 'Add to Unscheduled'
            : `Add Task${selectedDays.length > 1 ? `s (${selectedDays.length})` : ''}`
          }
        </button>
      </form>
    </BottomSheet>
  )
}
