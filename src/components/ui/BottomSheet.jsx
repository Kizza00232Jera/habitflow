import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export default function BottomSheet({ open, onClose, title, children }) {
  const [visible, setVisible] = useState(false)
  const [dragging, setDragging] = useState(false)
  const dragStartY = useRef(0)
  const dragOffset = useRef(0)
  const sheetRef = useRef(null)

  useEffect(() => {
    if (open) {
      setVisible(true)
    } else {
      const timer = setTimeout(() => setVisible(false), 200)
      return () => clearTimeout(timer)
    }
  }, [open])

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose?.()
  }

  function handleDragStart(e) {
    setDragging(true)
    dragStartY.current = e.touches[0].clientY
    dragOffset.current = 0
  }

  function handleDragMove(e) {
    if (!dragging) return
    const diff = e.touches[0].clientY - dragStartY.current
    dragOffset.current = Math.max(0, diff)
    if (sheetRef.current) {
      sheetRef.current.style.transform = `translateY(${dragOffset.current}px)`
    }
  }

  function handleDragEnd() {
    setDragging(false)
    if (sheetRef.current) {
      const sheetHeight = sheetRef.current.offsetHeight
      if (dragOffset.current > sheetHeight * 0.3) {
        onClose?.()
      } else {
        sheetRef.current.style.transform = 'translateY(0)'
      }
    }
  }

  if (!visible) return null

  return createPortal(
    <div
      className={`fixed inset-0 flex items-end justify-center transition-colors duration-200 ${
        open ? 'bg-black/60 backdrop-blur-sm' : 'bg-transparent pointer-events-none'
      }`}
      onClick={handleBackdropClick}
    >
      <div
        ref={sheetRef}
        className={`w-full max-w-[430px] bg-bg-surface rounded-t-2xl transition-transform duration-200 ease-out ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        onTouchStart={handleDragStart}
        onTouchMove={handleDragMove}
        onTouchEnd={handleDragEnd}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-text-tertiary/40" />
        </div>

        {title && (
          <div className="px-5 pb-3">
            <h3 className="font-display text-lg font-bold text-text-primary">{title}</h3>
          </div>
        )}

        <div className="px-5 pb-8 max-h-[70dvh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>,
    document.body
  )
}
