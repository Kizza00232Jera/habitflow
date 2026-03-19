import { useState, useRef } from 'react'
import { toShortDate, parseISO } from '../../utils/dateUtils'

export default function TaskItem({ task, onToggle, onDelete, onMove, onCopy, onBacklog }) {
  const [offset, setOffset] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const startX = useRef(0)
  const currentX = useRef(0)

  function handleTouchStart(e) {
    startX.current = e.touches[0].clientX
    currentX.current = startX.current
    setSwiping(true)
  }

  function handleTouchMove(e) {
    if (!swiping) return
    currentX.current = e.touches[0].clientX
    const diff = currentX.current - startX.current
    // Clamp: allow right swipe up to 100px, left swipe up to -200px
    const clamped = Math.max(-200, Math.min(100, diff))
    setOffset(clamped)
  }

  function handleTouchEnd() {
    setSwiping(false)
    if (offset > 80) {
      // Right swipe: complete
      onToggle?.(task.id)
      setOffset(0)
    } else if (offset < -80) {
      // Left swipe: show actions (snap to reveal)
      setOffset(-180)
    } else {
      setOffset(0)
    }
  }

  function closeActions() {
    setOffset(0)
  }

  return (
    <div className="relative overflow-hidden rounded-lg mb-2">
      {/* Action strip (revealed on left swipe) */}
      <div className="absolute inset-y-0 right-0 flex items-stretch">
        <button
          onClick={() => { onToggle?.(task.id); closeActions() }}
          className="w-11 flex items-center justify-center bg-success text-white text-xs font-body"
        >
          ✓
        </button>
        <button
          onClick={() => { onMove?.(task.id); closeActions() }}
          className="w-11 flex items-center justify-center bg-accent text-white text-xs font-body"
        >
          →
        </button>
        <button
          onClick={() => { onCopy?.(task.id); closeActions() }}
          className="w-11 flex items-center justify-center bg-accent-warm text-white text-xs font-body"
        >
          📋
        </button>
        <button
          onClick={() => { onBacklog?.(task.id); closeActions() }}
          className="w-11 flex items-center justify-center bg-text-tertiary text-white text-xs font-body"
        >
          📥
        </button>
        <button
          onClick={() => { onDelete?.(task.id); closeActions() }}
          className="w-11 flex items-center justify-center bg-accent-pink text-white text-xs font-body"
        >
          ✕
        </button>
      </div>

      {/* Swipeable content */}
      <div
        className={`relative bg-bg-elevated px-4 py-3 flex items-center gap-3 ${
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
          className={`flex-1 text-left font-body text-sm transition-all duration-150 ${
            task.done
              ? 'line-through text-text-tertiary'
              : 'text-text-primary'
          }`}
        >
          {task.text}
        </button>

        {/* Carried-over badge */}
        {task.movedFrom && (
          <span className="text-[10px] font-mono bg-accent/15 text-accent px-1.5 py-0.5 rounded-full whitespace-nowrap">
            ↩ {toShortDate(parseISO(task.movedFrom))}
          </span>
        )}
      </div>
    </div>
  )
}
