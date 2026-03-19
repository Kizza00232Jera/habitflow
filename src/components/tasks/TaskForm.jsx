import { useState } from 'react'
import { addDays, format } from 'date-fns'
import { toDateString } from '../../utils/dateUtils'
import BottomSheet from '../ui/BottomSheet'

export default function TaskForm({ open, onClose, onSubmit }) {
  const [text, setText] = useState('')
  const [selectedDays, setSelectedDays] = useState([])
  const [unscheduled, setUnscheduled] = useState(false)

  const today = new Date()
  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(today, i))

  function toggleDay(dateStr) {
    setUnscheduled(false)
    setSelectedDays((prev) =>
      prev.includes(dateStr)
        ? prev.filter((d) => d !== dateStr)
        : [...prev, dateStr]
    )
  }

  function toggleUnscheduled() {
    setUnscheduled(!unscheduled)
    setSelectedDays([])
  }

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    if (!unscheduled && selectedDays.length === 0) return

    if (unscheduled) {
      onSubmit({ text: trimmed, dates: [''] })
    } else {
      onSubmit({ text: trimmed, dates: selectedDays })
    }
    setText('')
    setSelectedDays([])
    setUnscheduled(false)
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
