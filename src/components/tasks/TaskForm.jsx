import { useState } from 'react'
import { addDays, format } from 'date-fns'
import { toDateString } from '../../utils/dateUtils'
import BottomSheet from '../ui/BottomSheet'

export default function TaskForm({ open, onClose, onSubmit }) {
  const [text, setText] = useState('')
  const [selectedDays, setSelectedDays] = useState([])
  const [unscheduled, setUnscheduled] = useState(false)
  const [reminders, setReminders] = useState([])
  const [showReminderPicker, setShowReminderPicker] = useState(false)

  const today = new Date()
  const todayStr = toDateString(today)
  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(today, i))

  const futureDates = selectedDays.filter((d) => d > todayStr)
  const earliestFuture = futureDates.length > 0 ? [...futureDates].sort()[0] : null
  const showReminders = futureDates.length > 0

  // Days available as reminders: today up to (but not including) earliest task date
  const reminderDays = earliestFuture
    ? nextDays.filter((d) => toDateString(d) < earliestFuture)
    : []

  function toggleReminder(dateStr) {
    if (reminders.includes(dateStr)) {
      setReminders((prev) => prev.filter((r) => r !== dateStr))
    } else {
      setReminders((prev) => [...prev, dateStr])
      setShowReminderPicker(false)
    }
  }

  function toggleDay(dateStr) {
    setUnscheduled(false)
    setSelectedDays((prev) =>
      prev.includes(dateStr)
        ? prev.filter((d) => d !== dateStr)
        : [...prev, dateStr]
    )
    // Remove reminder dates that would no longer be before the task
    setReminders((prev) => prev.filter((r) => r < dateStr))
  }

  function toggleUnscheduled() {
    setUnscheduled(!unscheduled)
    setSelectedDays([])
    setReminders([])
    setShowReminderPicker(false)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    if (!unscheduled && selectedDays.length === 0) return

    if (unscheduled) {
      onSubmit({ text: trimmed, dates: [''], reminders: [] })
    } else {
      onSubmit({ text: trimmed, dates: selectedDays, reminders })
    }
    setText('')
    setSelectedDays([])
    setUnscheduled(false)
    setReminders([])
    setShowReminderPicker(false)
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
                  const isToday = dateStr === toDateString(today)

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

        {/* Reminders — only show when future dates selected */}
        {showReminders && (
          <div>
            <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
              Remind me
            </label>

            {/* Selected reminder chips */}
            {reminders.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {[...reminders].sort().map((dateStr) => {
                  const d = new Date(dateStr + 'T00:00:00')
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => toggleReminder(dateStr)}
                      className="flex items-center gap-1 bg-accent/15 text-accent text-[11px] font-mono px-2.5 py-1 rounded-full transition-colors duration-150 active:scale-95"
                    >
                      {format(d, 'MMM d')}
                      <span className="text-accent/60 text-[10px] ml-0.5">×</span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Add reminder button + inline picker */}
            {reminderDays.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowReminderPicker((p) => !p)}
                  className="flex items-center gap-1.5 text-xs font-body text-text-tertiary transition-opacity duration-150 active:opacity-60"
                >
                  <span className={`text-sm leading-none transition-transform duration-150 inline-block ${showReminderPicker ? 'rotate-45' : ''}`}>+</span>
                  Add reminder
                </button>

                {showReminderPicker && (
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {reminderDays.map((day) => {
                      const dateStr = toDateString(day)
                      const isSelected = reminders.includes(dateStr)
                      const isToday = dateStr === todayStr
                      return (
                        <button
                          key={dateStr}
                          type="button"
                          onClick={() => toggleReminder(dateStr)}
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
                )}
              </>
            )}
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
