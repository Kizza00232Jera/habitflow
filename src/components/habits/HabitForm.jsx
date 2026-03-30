import { useState, useMemo, useEffect } from 'react'
import { format, addDays, eachDayOfInterval, parseISO } from 'date-fns'
import { toDateString } from '../../utils/dateUtils'
import BottomSheet from '../ui/BottomSheet'
import EmojiPicker from '../ui/EmojiPicker'

const COLOR_OPTIONS = [
  '#F97316', '#3B82F6', '#8B5CF6', '#EC4899',
  '#22C55E', '#EAB308', '#EF4444', '#06B6D4',
]

export default function HabitForm({ open, onClose, onSubmit, editHabit = null }) {
  const today = toDateString(new Date())
  const defaultEnd = toDateString(addDays(new Date(), 30))

  const [name, setName] = useState(editHabit?.name || '')
  const [emoji, setEmoji] = useState(editHabit?.emoji || '💪')
  const [color, setColor] = useState(editHabit?.color || '#F97316')
  const [startDate, setStartDate] = useState(editHabit?.createdAt || today)
  const [endDate, setEndDate] = useState(editHabit?.endDate || defaultEnd)
  const [noEndDate, setNoEndDate] = useState(editHabit ? !editHabit.endDate : false)
  const [repeatDays, setRepeatDays] = useState(editHabit?.repeatDays || [0, 1, 2, 3, 4, 5, 6])
  const [scheduleMode, setScheduleMode] = useState(
    editHabit?.customDates?.length > 0 ? 'custom' : 'pattern'
  )
  const [customDates, setCustomDates] = useState(editHabit?.customDates || [])
  const [reminderEnabled, setReminderEnabled] = useState(editHabit?.reminderEnabled || false)

  useEffect(() => {
    if (editHabit) {
      setName(editHabit.name || '')
      setEmoji(editHabit.emoji || '💪')
      setColor(editHabit.color || '#F97316')
      setStartDate(editHabit.createdAt || today)
      setEndDate(editHabit.endDate || defaultEnd)
      setNoEndDate(!editHabit.endDate)
      setRepeatDays(editHabit.repeatDays || [0, 1, 2, 3, 4, 5, 6])
      setScheduleMode(editHabit.customDates?.length > 0 ? 'custom' : 'pattern')
      setCustomDates(editHabit.customDates || [])
      setReminderEnabled(editHabit.reminderEnabled || false)
    }
  }, [editHabit])

  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
  const DAY_LABELS = { 0: 'Su', 1: 'Mo', 2: 'Tu', 3: 'We', 4: 'Th', 5: 'Fr', 6: 'Sa' }

  // Generate all dates in the start→end range for custom picker
  const rangeDates = useMemo(() => {
    if (noEndDate) return []
    try {
      const start = parseISO(startDate)
      const end = parseISO(endDate)
      if (end < start) return []
      return eachDayOfInterval({ start, end })
    } catch {
      return []
    }
  }, [startDate, endDate, noEndDate])

  function toggleDay(day) {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    )
  }

  function toggleCustomDate(dateStr) {
    setCustomDates((prev) =>
      prev.includes(dateStr)
        ? prev.filter((d) => d !== dateStr)
        : [...prev, dateStr].sort()
    )
  }

  function setPreset(preset) {
    setScheduleMode('pattern')
    setCustomDates([])
    if (preset === 'every') setRepeatDays([0, 1, 2, 3, 4, 5, 6])
    else if (preset === 'weekdays') setRepeatDays([1, 2, 3, 4, 5])
    else if (preset === 'weekends') setRepeatDays([0, 6])
  }

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onSubmit({
      name: trimmed,
      emoji,
      color,
      createdAt: startDate,
      endDate: noEndDate ? null : endDate,
      repeatDays: scheduleMode === 'pattern' ? repeatDays : [0, 1, 2, 3, 4, 5, 6],
      customDates: scheduleMode === 'custom' ? customDates : [],
      reminderEnabled,
    })
    setName('')
    setEmoji('💪')
    setColor('#F97316')
    setStartDate(today)
    setEndDate(defaultEnd)
    setNoEndDate(false)
    setRepeatDays([0, 1, 2, 3, 4, 5, 6])
    setScheduleMode('pattern')
    setCustomDates([])
    setReminderEnabled(false)
    onClose()
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={editHabit ? 'Edit Habit' : 'New Habit'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name input */}
        <div>
          <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Cold Shower"
            autoFocus
            className="w-full bg-bg-elevated rounded-lg px-4 py-3 text-sm font-body text-text-primary placeholder-text-tertiary outline-none border border-border focus:border-accent transition-colors duration-150"
          />
        </div>

        {/* Date range */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
              Start
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-bg-elevated rounded-lg px-3 py-2.5 text-xs font-mono text-text-primary outline-none border border-border focus:border-accent transition-colors duration-150"
            />
          </div>
          <div className="flex-1">
            <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
              End
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={noEndDate}
              className="w-full bg-bg-elevated rounded-lg px-3 py-2.5 text-xs font-mono text-text-primary outline-none border border-border focus:border-accent transition-colors duration-150 disabled:opacity-30"
            />
          </div>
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

        {/* Repeat schedule */}
        <div>
          <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
            Repeat on
          </label>
          <div className="flex gap-1.5 mb-2 flex-wrap">
            <button
              type="button"
              onClick={() => setPreset('every')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-body font-medium transition-all duration-150 ${
                scheduleMode === 'pattern' && repeatDays.length === 7 ? 'bg-accent/15 text-accent' : 'bg-bg-elevated text-text-tertiary'
              }`}
            >
              Every day
            </button>
            <button
              type="button"
              onClick={() => setPreset('weekdays')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-body font-medium transition-all duration-150 ${
                scheduleMode === 'pattern' && repeatDays.length === 5 && !repeatDays.includes(0) && !repeatDays.includes(6)
                  ? 'bg-accent/15 text-accent' : 'bg-bg-elevated text-text-tertiary'
              }`}
            >
              Weekdays
            </button>
            <button
              type="button"
              onClick={() => setPreset('weekends')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-body font-medium transition-all duration-150 ${
                scheduleMode === 'pattern' && repeatDays.length === 2 && repeatDays.includes(0) && repeatDays.includes(6)
                  ? 'bg-accent/15 text-accent' : 'bg-bg-elevated text-text-tertiary'
              }`}
            >
              Weekends
            </button>
            {!noEndDate && (
              <button
                type="button"
                onClick={() => { setScheduleMode('custom'); setRepeatDays([0,1,2,3,4,5,6]) }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-body font-medium transition-all duration-150 ${
                  scheduleMode === 'custom' ? 'bg-accent/15 text-accent' : 'bg-bg-elevated text-text-tertiary'
                }`}
              >
                Custom
              </button>
            )}
          </div>

          {scheduleMode === 'pattern' && (
            <div className="flex gap-1.5">
              {DAY_ORDER.map((dayNum) => (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => toggleDay(dayNum)}
                  className={`flex-1 py-2 rounded-lg text-[11px] font-mono font-medium transition-all duration-150 ${
                    repeatDays.includes(dayNum)
                      ? 'bg-accent text-white'
                      : 'bg-bg-elevated text-text-tertiary'
                  }`}
                >
                  {DAY_LABELS[dayNum]}
                </button>
              ))}
            </div>
          )}

          {scheduleMode === 'custom' && rangeDates.length > 0 && (
            <div>
              <div className="grid grid-cols-7 gap-1">
                {rangeDates.map((day) => {
                  const dateStr = toDateString(day)
                  const isSelected = customDates.includes(dateStr)
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => toggleCustomDate(dateStr)}
                      className={`flex flex-col items-center py-1 rounded-lg text-center transition-all duration-150 active:scale-95 ${
                        isSelected
                          ? 'bg-accent/20 border border-accent'
                          : 'bg-bg-elevated border border-transparent'
                      }`}
                    >
                      <span className="text-[8px] font-mono text-text-tertiary">
                        {format(day, 'EEE').substring(0, 2)}
                      </span>
                      <span className="text-[10px] font-mono text-text-primary">
                        {format(day, 'd')}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="text-[10px] font-mono text-text-tertiary mt-1.5">
                {customDates.length} day{customDates.length !== 1 ? 's' : ''} selected
              </p>
            </div>
          )}

          {scheduleMode === 'custom' && rangeDates.length === 0 && (
            <p className="text-[10px] font-body text-text-tertiary italic py-2">
              Set a start and end date to pick custom days.
            </p>
          )}
        </div>

        {/* Color picker */}
        <div>
          <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
            Color
          </label>
          <div className="flex gap-2">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full transition-all duration-150 ${
                  color === c ? 'ring-2 ring-offset-2 ring-offset-bg-surface scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Emoji picker */}
        <div>
          <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
            Icon
          </label>
          <EmojiPicker selected={emoji} onSelect={setEmoji} />
        </div>

        {/* Reminder */}
        <div>
          <label className="text-[11px] font-body text-text-tertiary uppercase tracking-wider block mb-1.5">
            Reminder
          </label>
          <button
            type="button"
            onClick={() => setReminderEnabled(!reminderEnabled)}
            className="w-full flex items-center justify-between bg-bg-elevated rounded-lg px-4 py-3"
          >
            <span className="text-sm font-body text-text-primary">Include in morning digest</span>
            <div className={`w-10 h-6 rounded-full transition-colors duration-150 flex items-center ${
              reminderEnabled ? 'bg-accent justify-end' : 'bg-border justify-start'
            }`}>
              <div className="w-5 h-5 bg-white rounded-full mx-0.5 shadow-sm" />
            </div>
          </button>
          <p className="text-[10px] font-body text-text-tertiary mt-1 px-1">
            This habit will appear in your daily morning push notification
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="w-full bg-accent text-white font-body font-semibold text-sm py-3 rounded-xl active:scale-[0.98] transition-transform duration-100"
        >
          {editHabit ? 'Save Changes' : 'Add Habit'}
        </button>
      </form>
    </BottomSheet>
  )
}
