import { useState, useRef } from 'react'
import { toShortDate, parseISO } from '../../utils/dateUtils'

export default function TaskItem({ task, onToggle, onShowActions }) {
  const [offset, setOffset] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const startX = useRef(0)

  function handleTouchStart(e) {
    startX.current = e.touches[0].clientX
    setSwiping(true)
  }

  function handleTouchMove(e) {
    if (!swiping) return
    const diff = e.touches[0].clientX - startX.current
    setOffset(Math.max(-100, Math.min(80, diff)))
  }

  function handleTouchEnd() {
    setSwiping(false)
    if (offset > 60) {
      onToggle?.(task.id)
    } else if (offset < -60) {
      onShowActions?.(task)
    }
    setOffset(0)
  }

  return (
    <div className="relative overflow-hidden rounded-lg mb-2">
      <div
        className={`relative bg-bg-elevated px-4 py-3 flex items-center gap-2 ${
          !swiping ? 'transition-transform duration-150 ease-out' : ''
        }`}
        style={{ transform: `translateX(${offset}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Tap to toggle */}
        <button
          onClick={() => onToggle?.(task.id)}
          className="flex-1 text-left transition-all duration-150"
        >
          <span className={`font-body text-sm block ${
            task.done ? 'line-through text-text-tertiary' : 'text-text-primary'
          }`}>
            {task.text}
          </span>
          {task.startTime && (
            <span className="text-[10px] font-mono text-text-tertiary mt-0.5 block">
              {task.startTime}{task.endTime ? ` – ${task.endTime}` : ''}
            </span>
          )}
        </button>

        {/* Carried-over badge */}
        {task.movedFrom && (
          <span className="text-[10px] font-mono bg-accent/15 text-accent px-1.5 py-0.5 rounded-full whitespace-nowrap">
            ↩ {toShortDate(parseISO(task.movedFrom))}
          </span>
        )}

        {/* Three-dot menu */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onShowActions?.(task)
          }}
          className="shrink-0 w-6 h-6 flex items-center justify-center text-text-tertiary hover:text-text-secondary transition-colors duration-150"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="5" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="12" cy="19" r="2" />
          </svg>
        </button>
      </div>
    </div>
  )
}
