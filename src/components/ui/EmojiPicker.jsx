import { useState } from 'react'

const EMOJI_GROUPS = [
  {
    label: 'Fitness',
    emojis: ['💪', '🏃', '🚿', '🧘', '🏋️', '🚴', '⛹️', '🤸', '🏊', '🥊'],
  },
  {
    label: 'Mind',
    emojis: ['📚', '✍️', '🧠', '🎯', '📝', '💡', '🎓', '📖', '🔬', '🧩'],
  },
  {
    label: 'Health',
    emojis: ['💧', '🥗', '💊', '😴', '🍎', '🥦', '🫀', '🦷', '👁️', '🩺'],
  },
  {
    label: 'Lifestyle',
    emojis: ['🌅', '🧹', '💰', '🎵', '🎨', '📱', '🚫', '✅', '⏰', '🌙'],
  },
]

export default function EmojiPicker({ selected, onSelect }) {
  return (
    <div className="space-y-3">
      {EMOJI_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="text-[10px] font-body text-text-tertiary uppercase tracking-wider mb-1.5">
            {group.label}
          </p>
          <div className="flex flex-wrap gap-2">
            {group.emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onSelect(emoji)}
                className={`w-10 h-10 flex items-center justify-center rounded-lg text-lg transition-all duration-150 ${
                  selected === emoji
                    ? 'bg-accent/20 border border-accent scale-110'
                    : 'bg-bg-elevated border border-transparent active:scale-95'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
