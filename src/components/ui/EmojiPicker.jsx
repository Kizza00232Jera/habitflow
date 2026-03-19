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
  const [activeTab, setActiveTab] = useState(0)

  return (
    <div>
      {/* Category tabs */}
      <div className="flex gap-1.5 mb-2">
        {EMOJI_GROUPS.map((group, i) => (
          <button
            key={group.label}
            type="button"
            onClick={() => setActiveTab(i)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-body font-medium transition-all duration-150 ${
              i === activeTab
                ? 'bg-accent/15 text-accent'
                : 'bg-bg-elevated text-text-tertiary'
            }`}
          >
            {group.label}
          </button>
        ))}
      </div>

      {/* Emojis for active tab */}
      <div className="flex flex-wrap gap-1.5">
        {EMOJI_GROUPS[activeTab].emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className={`w-9 h-9 flex items-center justify-center rounded-lg text-base transition-all duration-150 ${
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
  )
}
