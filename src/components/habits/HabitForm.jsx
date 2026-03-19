import { useState } from 'react'
import BottomSheet from '../ui/BottomSheet'
import EmojiPicker from '../ui/EmojiPicker'

const COLOR_OPTIONS = [
  '#F97316', '#3B82F6', '#8B5CF6', '#EC4899',
  '#22C55E', '#EAB308', '#EF4444', '#06B6D4',
]

export default function HabitForm({ open, onClose, onSubmit, editHabit = null }) {
  const [name, setName] = useState(editHabit?.name || '')
  const [emoji, setEmoji] = useState(editHabit?.emoji || '💪')
  const [color, setColor] = useState(editHabit?.color || '#F97316')

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onSubmit({ name: trimmed, emoji, color })
    setName('')
    setEmoji('💪')
    setColor('#F97316')
    onClose()
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={editHabit ? 'Edit Habit' : 'New Habit'}>
      <form onSubmit={handleSubmit} className="space-y-5">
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
                style={{
                  backgroundColor: c,
                  ringColor: c,
                }}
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
