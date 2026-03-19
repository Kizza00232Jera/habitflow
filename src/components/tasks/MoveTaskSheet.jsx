import { useEffect, useState } from 'react'
import { addDays, format } from 'date-fns'
import { toDateString, toDayName } from '../../utils/dateUtils'
import { getSuggestedDay } from '../../store/taskStore'
import BottomSheet from '../ui/BottomSheet'

export default function MoveTaskSheet({ open, onClose, task, onMove, onCopy, initialMode = 'move' }) {
  const [mode, setMode] = useState(initialMode)
  const [suggestedDay, setSuggestedDay] = useState(null)

  // Generate next 14 days
  const today = new Date()
  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(today, i + 1))

  useEffect(() => {
    if (open && task) {
      setMode(initialMode)
      getSuggestedDay(task.text).then(setSuggestedDay)
    }
  }, [open, task, initialMode])

  function handleSelect(date) {
    const dateStr = toDateString(date)
    if (mode === 'move') {
      onMove?.(task.id, dateStr)
    } else {
      onCopy?.(task.id, dateStr)
    }
    onClose()
  }

  if (!task) return null

  return (
    <BottomSheet open={open} onClose={onClose} title={mode === 'move' ? 'Move Task' : 'Copy Task'}>
      {/* Mode toggle */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMode('move')}
          className={`flex-1 py-2 rounded-lg text-xs font-body font-medium transition-all duration-150 ${
            mode === 'move'
              ? 'bg-accent text-white'
              : 'bg-bg-elevated text-text-secondary'
          }`}
        >
          Move
        </button>
        <button
          onClick={() => setMode('copy')}
          className={`flex-1 py-2 rounded-lg text-xs font-body font-medium transition-all duration-150 ${
            mode === 'copy'
              ? 'bg-accent text-white'
              : 'bg-bg-elevated text-text-secondary'
          }`}
        >
          Copy
        </button>
      </div>

      {/* Task preview */}
      <div className="bg-bg-elevated rounded-lg px-3 py-2 mb-4">
        <p className="text-xs font-body text-text-secondary truncate">{task.text}</p>
      </div>

      {/* Day picker */}
      <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
        {nextDays.map((day) => {
          const dayOfWeek = day.getDay()
          const isSuggested = suggestedDay !== null && dayOfWeek === suggestedDay

          return (
            <button
              key={toDateString(day)}
              onClick={() => handleSelect(day)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-all duration-150 active:scale-[0.98] ${
                isSuggested
                  ? 'bg-accent/10 border border-accent/30'
                  : 'bg-bg-elevated border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-body font-medium text-text-primary">
                  {format(day, 'EEEE')}
                </span>
                <span className="text-[10px] font-mono text-text-tertiary">
                  {format(day, 'MMM d')}
                </span>
              </div>
              {isSuggested && (
                <span className="text-[9px] font-mono text-accent bg-accent/15 px-1.5 py-0.5 rounded-full">
                  🔮 Suggested
                </span>
              )}
            </button>
          )
        })}
      </div>
    </BottomSheet>
  )
}
