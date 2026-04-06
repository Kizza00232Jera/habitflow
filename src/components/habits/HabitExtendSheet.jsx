import { useState, useMemo } from 'react'
import { addDays, parseISO, differenceInDays } from 'date-fns'
import { toDateString } from '../../utils/dateUtils'
import BottomSheet from '../ui/BottomSheet'

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const DAY_LABELS = { 0: 'Su', 1: 'Mo', 2: 'Tu', 3: 'We', 4: 'Th', 5: 'Fr', 6: 'Sa' }

export default function HabitExtendSheet({ habit, open, onClose, onExtend, onLetEnd }) {
  const today = toDateString(new Date())
  const defaultNewEnd = toDateString(addDays(new Date(), 30))

  const [endDate, setEndDate] = useState(defaultNewEnd)
  const [noEndDate, setNoEndDate] = useState(false)
  const [repeatDays, setRepeatDays] = useState(habit?.repeatDays || [0, 1, 2, 3, 4, 5, 6])

  const daysLeft = useMemo(() => {
    if (!habit?.endDate) return null
    try {
      return differenceInDays(parseISO(habit.endDate), new Date())
    } catch {
      return null
    }
  }, [habit?.endDate])

  function toggleDay(day) {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    )
  }

  function setPreset(preset) {
    if (preset === 'every') setRepeatDays([0, 1, 2, 3, 4, 5, 6])
    else if (preset === 'weekdays') setRepeatDays([1, 2, 3, 4, 5])
    else if (preset === 'weekends') setRepeatDays([0, 6])
  }

  function handleExtend() {
    onExtend({
      endDate: noEndDate ? null : endDate,
      repeatDays,
    })
  }

  if (!habit) return null

  const daysLeftText = daysLeft === null
    ? null
    : daysLeft <= 0
    ? 'ended'
    : daysLeft === 1
    ? '1 day left'
    : `${daysLeft} days left`

  return (
    <BottomSheet open={open} onClose={onClose} title="Extend habit?">
      <div className="space-y-4">
        {/* Habit info */}
        <div className="flex items-center gap-3 bg-bg-elevated rounded-xl px-4 py-3">
          <span className="text-2xl">{habit.emoji}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-body font-semibold text-text-primary truncate">{habit.name}</p>
            {daysLeftText && (
              <p className={`text-[11px] font-mono mt-0.5 ${daysLeft <= 0 ? 'text-text-tertiary' : 'text-accent'}`}>
                {daysLeftText}
              </p>
            )}
          </div>
        </div>

        {/* New end date */}
        <div>
          <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
            New end date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={noEndDate}
            min={today}
            className="w-full bg-bg-elevated rounded-lg px-3 py-2.5 text-sm font-mono text-text-primary outline-none border border-border focus:border-accent transition-colors duration-150 disabled:opacity-30"
          />
        </div>

        {/* No end date toggle */}
        <button
          type="button"
          onClick={() => setNoEndDate(!noEndDate)}
          className={`flex items-center gap-2 text-xs font-body transition-colors duration-150 ${
            noEndDate ? 'text-accent' : 'text-text-tertiary'
          }`}
        >
          <div className={`w-4 h-4 rounded flex items-center justify-center border transition-all duration-150 ${
            noEndDate ? 'bg-accent border-accent' : 'border-text-tertiary/40'
          }`}>
            {noEndDate && (
              <svg width="8" height="8" viewBox="0 0 14 14" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
                <polyline points="2.5 7 5.5 10.5 11.5 3.5" />
              </svg>
            )}
          </div>
          No end date (runs indefinitely)
        </button>

        {/* Schedule */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider">
              Schedule
            </label>
            <div className="flex gap-1">
              {['every', 'weekdays', 'weekends'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className="text-[10px] font-body text-text-tertiary bg-bg-elevated px-2 py-0.5 rounded-md active:opacity-60"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-1.5">
            {DAY_ORDER.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`flex-1 py-2 rounded-lg text-[11px] font-mono transition-all duration-150 active:scale-95 ${
                  repeatDays.includes(day)
                    ? 'bg-accent/20 text-accent border border-accent'
                    : 'bg-bg-elevated text-text-tertiary border border-transparent'
                }`}
              >
                {DAY_LABELS[day]}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onLetEnd}
            className="flex-1 py-3 rounded-xl text-sm font-body font-semibold text-text-tertiary bg-bg-elevated active:scale-[0.98] transition-transform duration-100"
          >
            Let it end
          </button>
          <button
            type="button"
            onClick={handleExtend}
            disabled={repeatDays.length === 0}
            className="flex-[2] py-3 rounded-xl text-sm font-body font-semibold text-white bg-accent active:scale-[0.98] transition-transform duration-100 disabled:opacity-40"
          >
            Extend habit
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}
